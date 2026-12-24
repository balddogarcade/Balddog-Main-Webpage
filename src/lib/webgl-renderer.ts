const VERT_SRC = `#version 300 es
in vec2 a_pos;
in vec2 a_uv;
out vec2 v_uv;
void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG_SRC = `#version 300 es
precision mediump float;
uniform sampler2D u_tex;
in vec2 v_uv;
out vec4 outColor;
void main() {
  outColor = texture(u_tex, v_uv);
}`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("No se pudo crear shader WebGL2");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader) ?? "Shader compile error";
    gl.deleteShader(shader);
    throw new Error(info);
  }
  return shader;
}

export type VideoRotationDeg = 0 | 90 | 180 | 270;

const GAME_ROTATION_DEG: Record<string, VideoRotationDeg> = {
  "1941": 270,
  aerofgt: 270,
  arkanoid: 90,
  bladestl: 90,
  ddonpach: 270,
  digdug: 90,
  dkong: 90,
  dkongjr: 90,
  gaiapols: 90,
  gunbird2: 270,
  gunsmoke: 270,
  mercs: 270,
  mspacman: 90,
  outzone: 270,
  pacplus: 90,
  raiden2: 270,
  rdft2: 270,
  rfjet: 270,
  samuraia: 270,
  tdragon2: 270,
  varth: 270,
};

/**
 * Returns the clockwise rotation in degrees needed to render a vertical (TATE)
 * arcade ROM upright when FBNeo outputs an unrotated framebuffer.
 */
export function getGameRotationDeg(slug: string | null | undefined): VideoRotationDeg {
  if (!slug) return 0;
  return GAME_ROTATION_DEG[slug.trim().toLowerCase()] ?? 0;
}

function getQuadForRotation(rotationDeg: VideoRotationDeg): Float32Array {
  // pos (x, y), uv (u, v) — texture origin (0,0) is top-left row 0 of source frame
  if (rotationDeg === 270) {
    // Rotate image 90° CCW (270° CW): source right edge -> top edge
    return new Float32Array([
      -1, -1, 0, 0,
       1, -1, 0, 1,
      -1,  1, 1, 0,
       1,  1, 1, 1,
    ]);
  }
  if (rotationDeg === 90) {
    // Rotate image 90° CW: source left edge -> top edge
    return new Float32Array([
      -1, -1, 1, 1,
       1, -1, 1, 0,
      -1,  1, 0, 1,
       1,  1, 0, 0,
    ]);
  }
  if (rotationDeg === 180) {
    return new Float32Array([
      -1, -1, 1, 0,
       1, -1, 0, 0,
      -1,  1, 1, 1,
       1,  1, 0, 1,
    ]);
  }
  return new Float32Array([
    -1, -1, 0, 1,
     1, -1, 1, 1,
    -1,  1, 0, 0,
     1,  1, 1, 0,
  ]);
}

/**
 * WebGL2 pixel-art renderer (gl.NEAREST) rendering at native framebuffer dimensions.
 */
export class WebGL2VideoRenderer {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;
  private currentRotation: VideoRotationDeg = 0;
  private texW = 0;
  private texH = 0;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    });
    if (!gl) {
      return;
    }
    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    const prog = gl.createProgram();
    if (!prog) throw new Error("No se pudo crear programa WebGL2");
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.program = prog;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    this.vao = vao;

    const quad = getQuadForRotation(0);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    this.vbo = vbo;

    const posLoc = gl.getAttribLocation(prog, "a_pos");
    const uvLoc = gl.getAttribLocation(prog, "a_uv");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 16, 8);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.texture = tex;
  }

  renderFrame(
    rgba: Uint8Array,
    width: number,
    height: number,
    rotationDeg: VideoRotationDeg = 0
  ): void {
    if (width <= 0 || height <= 0) return;

    const swapDims = rotationDeg === 90 || rotationDeg === 270;
    const outW = swapDims ? height : width;
    const outH = swapDims ? width : height;

    if (this.canvas.width !== outW || this.canvas.height !== outH) {
      this.canvas.width = outW;
      this.canvas.height = outH;
    }

    const gl = this.gl;
    if (!gl || !this.program || !this.texture || !this.vao) {
      // Fallback 2D if WebGL2 is unavailable
      const ctx2d = this.canvas.getContext("2d");
      if (ctx2d) {
        const img = ctx2d.createImageData(width, height);
        img.data.set(rgba.subarray(0, width * height * 4));
        ctx2d.putImageData(img, 0, 0);
      }
      return;
    }

    if (this.currentRotation !== rotationDeg && this.vbo) {
      this.currentRotation = rotationDeg;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, getQuadForRotation(rotationDeg), gl.STATIC_DRAW);
    }

    gl.viewport(0, 0, outW, outH);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);

    if (this.texW !== width || this.texH !== height) {
      this.texW = width;
      this.texH = height;
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        width,
        height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        rgba
      );
    } else {
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        width,
        height,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        rgba
      );
    }

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy(): void {
    if (!this.gl) return;
    if (this.vbo) this.gl.deleteBuffer(this.vbo);
    if (this.texture) this.gl.deleteTexture(this.texture);
    if (this.vao) this.gl.deleteVertexArray(this.vao);
    if (this.program) this.gl.deleteProgram(this.program);
    this.gl = null;
  }
}
