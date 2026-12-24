import Phaser from 'phaser';
import { stripPlaceholderPrefix } from './data/names';
/** Player-facing text never shows the internal placeholder prefix `PH_` (Director, VS-1 finalization). Internal ids and data files are untouched: only what is DRAWN is cleaned.
 *  Names are cleaned at their source (data/names.ts, str()); this is the safety net for any other text a scene draws (card, status and habitat names read straight from data). */
let installed = false;
export function installDisplayNameGuard(): void {
  if (installed) return; installed = true;
  const proto = Phaser.GameObjects.Text.prototype; const orig = proto.setText;
  proto.setText = function (this: Phaser.GameObjects.Text, value: string | string[]): Phaser.GameObjects.Text {
    return orig.call(this, Array.isArray(value) ? value.map(stripPlaceholderPrefix) : stripPlaceholderPrefix(String(value)));
  };
}
