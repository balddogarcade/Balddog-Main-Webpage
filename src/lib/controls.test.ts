import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildJoypadMaskFromGamepad,
  buildJoypadMaskFromKeyboard,
  DEFAULT_CONTROL_BINDINGS,
  RETRO_BIT,
} from "./controls.ts";

describe("controls", () => {
  it("builds correct libretro joypad bitmask from keyboard codes", () => {
    const pressed = new Set(["ArrowUp", "KeyZ", "ShiftLeft"]);
    const mask = buildJoypadMaskFromKeyboard(pressed, DEFAULT_CONTROL_BINDINGS);
    assert.equal(
      mask,
      (1 << RETRO_BIT.UP) | (1 << RETRO_BIT.B) | (1 << RETRO_BIT.SELECT)
    );
  });

  it("builds correct bitmask from gamepad buttons and analog axes", () => {
    const buttons = Array.from({ length: 16 }, (_, i) => ({
      pressed: i === 0 || i === 9,
    }));
    const axes = [-0.8, 0.0];
    const mask = buildJoypadMaskFromGamepad(
      buttons,
      axes,
      DEFAULT_CONTROL_BINDINGS
    );
    assert.equal(
      mask,
      (1 << RETRO_BIT.B) | (1 << RETRO_BIT.START) | (1 << RETRO_BIT.LEFT)
    );
  });
});
