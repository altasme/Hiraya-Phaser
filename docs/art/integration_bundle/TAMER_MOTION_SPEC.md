# Tamer motion specification for continuous movement (ART to ENG)

Source of truth: `src/world/tamer.ts` and sheet `public/assets/world/placeholder/world_ph__tamer_sheet_v3.png` (1536x576, 16 columns x 4 rows of 96x144 frames, pivot (48,128) = feet).
| Item | Value |
|---|---|
| Rows (facings) | 0 down, 1 up, 2 left, 3 right. **Four facings only; no diagonal frames exist and none are needed.** Diagonal motion shows the dominant axis facing (horizontal when |vx| >= |vy|, otherwise vertical); keep the last facing when speed is 0 |
| Idle | columns 0-5, 6 frames at 6 fps |
| Walk cycle | columns 6-13, 8 frames, contact frames at phase 0 and 0.5 |
| Start pose | column 15, shown only on the transition from standing to moving (about 60 ms) |
| Stop pose | column 14, shown only on the transition from moving to standing (about 80 ms) after a contact frame (about 50 ms) |
| Stride | ground pixels per full cycle: 40 px vertical, 64 px horizontal. Phase advances by **distance travelled**: `phase += pathDistancePx / pxPerCycle[facing]`. At the proposed 3.6 tiles/s (230 px/s) that is about 5.8 cycles/s vertically and 3.6 cycles/s horizontally; if the vertical stride looks too fast in motion ART will tune `pxPerCycle` (one constant) |
| Diagonal speed | use path distance along the straight sprite path, so a 0.71 diagonal speed gives a proportionally slower cycle, no sliding |
| Continuity rules | the phase is never reset per tile; start/stop poses fire only at run start and run end; if a reject or reconcile teleports the sprite, phase is kept; an encounter or interaction event brings velocity to 0 within 80 ms |
| Interface ART codes against | per frame: `x, y` (render position in tiles or px), `vx, vy` (px/s), `facingHint` optional. ART derives speed, facing, phase and frame; ENG owns position and prediction |
