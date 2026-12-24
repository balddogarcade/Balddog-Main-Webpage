#!/usr/bin/env bash
set -euo pipefail

FBNEO_COMMIT="5f6bdff9451d5c3dedd3d992d7412660eb202cf4"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD_DIR="${ROOT_DIR}/.cache/wasm-build"
OUT_DIR="${ROOT_DIR}/public/wasm"

mkdir -p "${BUILD_DIR}" "${OUT_DIR}"

if ! command -v emcc >/dev/null 2>&1; then
  echo "ERROR: Emscripten (emcc) not found in PATH. Activate emsdk first."
  exit 1
fi

if [ ! -d "${BUILD_DIR}/fbneo" ]; then
  git clone https://github.com/libretro/FBNeo.git "${BUILD_DIR}/fbneo"
fi
git -C "${BUILD_DIR}/fbneo" fetch origin
git -C "${BUILD_DIR}/fbneo" checkout "${FBNEO_COMMIT}"

if [ ! -d "${BUILD_DIR}/rcheevos" ]; then
  git clone --depth 1 https://github.com/RetroAchievements/rcheevos.git "${BUILD_DIR}/rcheevos"
fi

if [ ! -d "${BUILD_DIR}/zstd" ]; then
  git clone --depth 1 --branch v1.5.6 https://github.com/facebook/zstd.git "${BUILD_DIR}/zstd"
fi

echo "Building FBNeo libretro static archive (deterministic single-thread)..."
emmake make -C "${BUILD_DIR}/fbneo/src/burner/libretro" \
  platform=emscripten \
  CC=emcc \
  CXX=em++ \
  AR=emar \
  EXTERNAL_ZLIB=0 \
  HAVE_GRIFFIN=0 \
  -j"$(nproc)"

cp "${BUILD_DIR}/fbneo/src/burner/libretro/fbneo_libretro_emscripten.bc" \
   "${BUILD_DIR}/fbneo/src/burner/libretro/fbneo_libretro_emscripten.a"

echo "Compiling rcheevos + zstd + bridge.cpp into fbneo.js / fbneo.wasm..."
emcc -O3 -fno-fast-math -ffp-contract=off \
  -Wl,--allow-multiple-definition \
  -DRC_DISABLE_LUA \
  -DZSTD_DISABLE_ASM \
  -DUSE_LIBRETRO_VFS \
  -s MODULARIZE=1 \
  -s EXPORT_NAME=createFbneoModule \
  -s ALLOW_MEMORY_GROWTH=1 \
  -s INITIAL_MEMORY=134217728 \
  -s FORCE_FILESYSTEM=1 \
  -s EXPORTED_RUNTIME_METHODS='["FS","ccall","cwrap","HEAPU8","HEAP16"]' \
  -s EXPORTED_FUNCTIONS='["_malloc","_free","_bd_init","_bd_load_game","_bd_set_input_frame","_bd_run_frame","_bd_run_frame_headless","_bd_reset","_bd_unload_game","_bd_get_video_ptr","_bd_get_video_width","_bd_get_video_height","_bd_get_audio_ptr","_bd_get_audio_frames","_bd_get_sample_rate","_bd_get_ram_ptr","_bd_get_ram_size","_bd_state_size","_bd_save_state","_bd_load_state","_bd_ram_hash","_bd_lboard_init","_bd_lboard_eval","_bd_lboard_reset","_bd_lboard_is_active","_bd_lboard_get_score","_bd_lboard_is_triggered","_bd_probe_coin","_bd_compress_zstd","_bd_free_buf"]' \
  -I"${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/include" \
  -I"${BUILD_DIR}/rcheevos/include" \
  -I"${BUILD_DIR}/rcheevos/src" \
  -I"${BUILD_DIR}/zstd/lib" \
  "${ROOT_DIR}/wasm/bridge.cpp" \
  "${BUILD_DIR}/rcheevos/src/runtime/"*.c \
  "${BUILD_DIR}/rcheevos/src/util/"*.c \
  "${BUILD_DIR}/zstd/lib/common/"*.c \
  "${BUILD_DIR}/zstd/lib/compress/"*.c \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/streams/file_stream_transforms.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/streams/file_stream.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/vfs/vfs_implementation.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/compat/compat_strl.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/encodings/encoding_utf.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/string/stdstring.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/file/file_path.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/file/file_path_io.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/file/retro_dirent.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/lists/string_list.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/lists/dir_list.c" \
  "${BUILD_DIR}/fbneo/src/burner/libretro/libretro-common/time/rtime.c" \
  -Wl,--start-group "${BUILD_DIR}/fbneo/src/burner/libretro/fbneo_libretro_emscripten.a" -Wl,--end-group \
  -o "${OUT_DIR}/fbneo.js"

gzip -9 -n -f "${OUT_DIR}/fbneo.wasm"
echo "Done: ${OUT_DIR}/fbneo.js and ${OUT_DIR}/fbneo.wasm.gz"
