#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>

#include "libretro.h"

extern "C" {
#include "rc_runtime.h"
#include "zstd.h"
}

namespace {

constexpr int MAX_VIDEO_W = 640;
constexpr int MAX_VIDEO_H = 480;
constexpr int MAX_AUDIO_FRAMES = 4096;
constexpr uint16_t RETRO_COIN_MASK = (1u << 2); // RETRO_DEVICE_ID_JOYPAD_SELECT

uint8_t g_video_rgba[MAX_VIDEO_W * MAX_VIDEO_H * 4];
int g_video_w = 320;
int g_video_h = 224;
retro_pixel_format g_pixel_format = RETRO_PIXEL_FORMAT_XRGB8888;

int16_t g_audio_pcm[MAX_AUDIO_FRAMES * 2];
int g_audio_frames = 0;
int g_sample_rate = 44100;

uint16_t g_inputs[4] = {0, 0, 0, 0};
bool g_core_inited = false;
bool g_game_loaded = false;
bool g_suppress_av = false;

rc_runtime_t* g_rc_runtime = nullptr;
bool g_lboard_active = false;
uint64_t g_lboard_score = 0;
bool g_lboard_triggered = false;

bool retro_environment_cb(unsigned cmd, void* data) {
  switch (cmd) {
    case RETRO_ENVIRONMENT_SET_PIXEL_FORMAT: {
      if (!data) return false;
      g_pixel_format = *reinterpret_cast<retro_pixel_format*>(data);
      return true;
    }
    case RETRO_ENVIRONMENT_GET_SYSTEM_DIRECTORY:
    case RETRO_ENVIRONMENT_GET_SAVE_DIRECTORY: {
      static const char* kDir = "/saves";
      if (data) *reinterpret_cast<const char**>(data) = kDir;
      return true;
    }
    case RETRO_ENVIRONMENT_GET_CAN_DUPE: {
      if (data) *reinterpret_cast<bool*>(data) = true;
      return true;
    }
    case RETRO_ENVIRONMENT_GET_VARIABLE: {
      // Lock DIP switches & core options to deterministic defaults
      if (data) {
        auto* var = reinterpret_cast<retro_variable*>(data);
        var->value = nullptr;
      }
      return false;
    }
    default:
      return false;
  }
}

void retro_video_refresh_cb(const void* data, unsigned width, unsigned height, size_t pitch) {
  if (g_suppress_av || !data || width == 0 || height == 0) return;
  if (width > MAX_VIDEO_W) width = MAX_VIDEO_W;
  if (height > MAX_VIDEO_H) height = MAX_VIDEO_H;
  g_video_w = static_cast<int>(width);
  g_video_h = static_cast<int>(height);

  const auto* src_bytes = reinterpret_cast<const uint8_t*>(data);
  for (unsigned y = 0; y < height; ++y) {
    const uint8_t* row = src_bytes + y * pitch;
    uint8_t* dst = g_video_rgba + (y * width * 4);
    if (g_pixel_format == RETRO_PIXEL_FORMAT_XRGB8888) {
      const auto* px = reinterpret_cast<const uint32_t*>(row);
      for (unsigned x = 0; x < width; ++x) {
        uint32_t c = px[x];
        dst[x * 4 + 0] = (c >> 16) & 0xFF;
        dst[x * 4 + 1] = (c >> 8) & 0xFF;
        dst[x * 4 + 2] = c & 0xFF;
        dst[x * 4 + 3] = 0xFF;
      }
    } else {
      // RGB565
      const auto* px = reinterpret_cast<const uint16_t*>(row);
      for (unsigned x = 0; x < width; ++x) {
        uint16_t c = px[x];
        uint8_t r = ((c >> 11) & 0x1F) * 255 / 31;
        uint8_t g = ((c >> 5) & 0x3F) * 255 / 63;
        uint8_t b = (c & 0x1F) * 255 / 31;
        dst[x * 4 + 0] = r;
        dst[x * 4 + 1] = g;
        dst[x * 4 + 2] = b;
        dst[x * 4 + 3] = 0xFF;
      }
    }
  }
}

void retro_audio_sample_cb(int16_t left, int16_t right) {
  if (g_suppress_av) return;
  if (g_audio_frames < MAX_AUDIO_FRAMES) {
    g_audio_pcm[g_audio_frames * 2 + 0] = left;
    g_audio_pcm[g_audio_frames * 2 + 1] = right;
    ++g_audio_frames;
  }
}

size_t retro_audio_sample_batch_cb(const int16_t* data, size_t frames) {
  if (g_suppress_av || !data) return frames;
  size_t count = frames;
  if (g_audio_frames + count > MAX_AUDIO_FRAMES) {
    count = MAX_AUDIO_FRAMES - g_audio_frames;
  }
  if (count > 0) {
    std::memcpy(g_audio_pcm + g_audio_frames * 2, data, count * 2 * sizeof(int16_t));
    g_audio_frames += static_cast<int>(count);
  }
  return frames;
}

void retro_input_poll_cb() {}

int16_t retro_input_state_cb(unsigned port, unsigned device, unsigned index, unsigned id) {
  if (port >= 4 || device != RETRO_DEVICE_JOYPAD || index != 0) return 0;
  return (g_inputs[port] & (1u << id)) ? 1 : 0;
}

uint32_t rc_read_memory_cb(uint32_t address, uint8_t* buffer, uint32_t num_bytes, void* /*ud*/) {
  if (!buffer || num_bytes == 0) return 0;
  const auto* ram = reinterpret_cast<const uint8_t*>(retro_get_memory_data(RETRO_MEMORY_SYSTEM_RAM));
  size_t ram_size = retro_get_memory_size(RETRO_MEMORY_SYSTEM_RAM);
  if (!ram || address + num_bytes > ram_size) {
    std::memset(buffer, 0, num_bytes);
    return 0;
  }
  std::memcpy(buffer, ram + address, num_bytes);
  return num_bytes;
}

void rc_event_cb(const rc_runtime_event_t* ev) {
  if (!ev) return;
  switch (ev->type) {
    case RC_RUNTIME_EVENT_LBOARD_STARTED:
      g_lboard_active = true;
      g_lboard_score = ev->value > 0 ? static_cast<uint64_t>(ev->value) : 0;
      break;
    case RC_RUNTIME_EVENT_LBOARD_UPDATED:
      if (g_lboard_active && ev->value >= 0) {
        g_lboard_score = static_cast<uint64_t>(ev->value);
      }
      break;
    case RC_RUNTIME_EVENT_LBOARD_CANCELED:
      g_lboard_active = false;
      break;
    case RC_RUNTIME_EVENT_LBOARD_TRIGGERED:
      g_lboard_active = false;
      g_lboard_triggered = true;
      if (ev->value >= 0) {
        g_lboard_score = static_cast<uint64_t>(ev->value);
      }
      break;
    default:
      break;
  }
}

}  // namespace

extern "C" {

void bd_init() {
  if (!g_core_inited) {
    retro_set_environment(retro_environment_cb);
    retro_set_video_refresh(retro_video_refresh_cb);
    retro_set_audio_sample(retro_audio_sample_cb);
    retro_set_audio_sample_batch(retro_audio_sample_batch_cb);
    retro_set_input_poll(retro_input_poll_cb);
    retro_set_input_state(retro_input_state_cb);
    retro_init();
    g_core_inited = true;
  }
}

int bd_load_game(const char* path) {
  if (!path) return 0;
  if (g_game_loaded) {
    retro_unload_game();
    g_game_loaded = false;
  }
  retro_game_info info{};
  info.path = path;
  if (!retro_load_game(&info)) {
    return 0;
  }
  g_game_loaded = true;
  retro_system_av_info av{};
  retro_get_system_av_info(&av);
  if (av.timing.sample_rate > 0) {
    g_sample_rate = static_cast<int>(av.timing.sample_rate);
  }
  return 1;
}

void bd_set_input_frame(uint16_t p0, uint16_t p1, uint16_t p2, uint16_t p3) {
  g_inputs[0] = p0;
  g_inputs[1] = p1;
  g_inputs[2] = p2;
  g_inputs[3] = p3;
}

void bd_run_frame() {
  g_suppress_av = false;
  g_audio_frames = 0;
  retro_run();
}

void bd_run_frame_headless() {
  g_suppress_av = true;
  g_audio_frames = 0;
  retro_run();
  g_suppress_av = false;
}

int bd_state_size() {
  if (!g_game_loaded) return 0;
  return static_cast<int>(retro_serialize_size());
}

int bd_save_state(uint8_t* dst, int max_len) {
  if (!g_game_loaded || !dst || max_len <= 0) return 0;
  size_t need = retro_serialize_size();
  if (need == 0 || static_cast<size_t>(max_len) < need) return 0;
  return retro_serialize(dst, need) ? static_cast<int>(need) : 0;
}

int bd_load_state(const uint8_t* src, int len) {
  if (!g_game_loaded || !src || len <= 0) return 0;
  return retro_unserialize(src, static_cast<size_t>(len)) ? 1 : 0;
}

uint32_t bd_ram_hash() {
  if (!g_game_loaded) return 0;
  const auto* ram = reinterpret_cast<const uint8_t*>(retro_get_memory_data(RETRO_MEMORY_SYSTEM_RAM));
  size_t ram_size = retro_get_memory_size(RETRO_MEMORY_SYSTEM_RAM);
  if (!ram || ram_size == 0) return 0;
  // Deterministic FNV-1a 32-bit hash over system RAM
  uint32_t hash = 2166136261u;
  for (size_t i = 0; i < ram_size; ++i) {
    hash ^= static_cast<uint32_t>(ram[i]);
    hash *= 16777619u;
  }
  return hash;
}

void bd_reset() {
  if (g_game_loaded) {
    retro_reset();
  }
  if (g_rc_runtime) {
    rc_runtime_reset(g_rc_runtime);
  }
  g_lboard_active = false;
  g_lboard_score = 0;
  g_lboard_triggered = false;
}

void bd_unload_game() {
  if (g_game_loaded) {
    retro_unload_game();
    g_game_loaded = false;
  }
}

uintptr_t bd_get_video_ptr() { return reinterpret_cast<uintptr_t>(g_video_rgba); }
int bd_get_video_width() { return g_video_w; }
int bd_get_video_height() { return g_video_h; }
uintptr_t bd_get_audio_ptr() { return reinterpret_cast<uintptr_t>(g_audio_pcm); }
int bd_get_audio_frames() { return g_audio_frames; }
int bd_get_sample_rate() { return g_sample_rate; }

uintptr_t bd_get_ram_ptr() {
  return reinterpret_cast<uintptr_t>(retro_get_memory_data(RETRO_MEMORY_SYSTEM_RAM));
}
int bd_get_ram_size() {
  return static_cast<int>(retro_get_memory_size(RETRO_MEMORY_SYSTEM_RAM));
}

int bd_lboard_init(const char* memaddr) {
  if (!g_rc_runtime) {
    g_rc_runtime = rc_runtime_alloc();
  } else {
    rc_runtime_reset(g_rc_runtime);
  }
  g_lboard_active = false;
  g_lboard_score = 0;
  g_lboard_triggered = false;
  if (!memaddr || !g_rc_runtime) return 0;
  return rc_runtime_activate_lboard(g_rc_runtime, 1, memaddr, nullptr, 0) == RC_OK ? 1 : 0;
}

void bd_lboard_eval() {
  if (!g_rc_runtime) return;
  rc_runtime_do_frame(g_rc_runtime, rc_event_cb, rc_read_memory_cb, nullptr, nullptr);
}

void bd_lboard_reset() {
  if (g_rc_runtime) rc_runtime_reset(g_rc_runtime);
  g_lboard_active = false;
  g_lboard_score = 0;
  g_lboard_triggered = false;
}

int bd_lboard_is_active() { return g_lboard_active ? 1 : 0; }
double bd_lboard_get_score() { return static_cast<double>(g_lboard_score); }
int bd_lboard_is_triggered() { return g_lboard_triggered ? 1 : 0; }

/**
 * Counterfactual CoinProbe (matching Android 0.6.0):
 * Compares 5 frames with a 3-frame coin pulse against 5 coinless frames
 * using temporary in-memory serialization without mutating user state.
 */
int bd_probe_coin() {
  if (!g_game_loaded) return 1;
  size_t state_size = retro_serialize_size();
  if (state_size == 0) return 1;

  std::vector<uint8_t> snapshot(state_size);
  if (!retro_serialize(snapshot.data(), state_size)) return 1;

  const size_t ram_size = retro_get_memory_size(RETRO_MEMORY_SYSTEM_RAM);
  const auto* ram_ptr = reinterpret_cast<const uint8_t*>(retro_get_memory_data(RETRO_MEMORY_SYSTEM_RAM));
  if (!ram_ptr || ram_size == 0) return 1;

  const uint16_t saved_p0 = g_inputs[0];
  std::vector<uint8_t> ram_coin(ram_size);
  std::vector<uint8_t> ram_nocoin(ram_size);

  // Branch A: 3 frames with coin + 2 settle frames
  for (int i = 0; i < 5; ++i) {
    g_inputs[0] = (i < 3) ? (saved_p0 | RETRO_COIN_MASK) : (saved_p0 & ~RETRO_COIN_MASK);
    retro_run();
  }
  std::memcpy(ram_coin.data(), ram_ptr, ram_size);

  // Restore snapshot and run Branch B: 5 coinless frames
  retro_unserialize(snapshot.data(), state_size);
  for (int i = 0; i < 5; ++i) {
    g_inputs[0] = saved_p0 & ~RETRO_COIN_MASK;
    retro_run();
  }
  std::memcpy(ram_nocoin.data(), ram_ptr, ram_size);

  // Restore original state & inputs
  retro_unserialize(snapshot.data(), state_size);
  g_inputs[0] = saved_p0;

  return std::memcmp(ram_coin.data(), ram_nocoin.data(), ram_size) != 0 ? 1 : 0;
}

uintptr_t bd_compress_zstd(const uint8_t* src, int src_len, int* out_len) {
  if (!src || src_len <= 0 || !out_len) return 0;
  size_t bound = ZSTD_compressBound(static_cast<size_t>(src_len));
  void* dst = std::malloc(bound);
  if (!dst) return 0;
  size_t res = ZSTD_compress(dst, bound, src, static_cast<size_t>(src_len), 6);
  if (ZSTD_isError(res)) {
    std::free(dst);
    *out_len = 0;
    return 0;
  }
  *out_len = static_cast<int>(res);
  return reinterpret_cast<uintptr_t>(dst);
}

void bd_free_buf(uintptr_t ptr) {
  if (ptr) std::free(reinterpret_cast<void*>(ptr));
}

}  // extern "C"
