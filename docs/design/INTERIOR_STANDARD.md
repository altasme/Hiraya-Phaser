# Interior room standard

Basis for every future interior. Director, 2026-12-29, on the Tamer Center walk-behind sheet:
"I like this. We keep this as an basis for future interiors".

Reference: `interior_standard/tamer_center_reference.jpg` (Tamer Center, behind and in front of each object).

## Build rules
1. **Art:** one painted background in the approved visual direction.
2. **Collision:** only each object's base footprint blocks. Wall-mounted things with no floor behind stay solid.
3. **Walk-behind:** each free-standing object is a transparent silhouette (object pixels only, no floor or floor shadow) with a base line. It draws over the Tamer when the Tamer's feet are above that line.
4. **Scale:** the Tamer is large enough to reach a counter.
5. **Access:** anything that looks usable (counter, computer) can be approached.
6. **Doorways:** nothing covers the Tamer's feet at the exit.

## Checks before showing it
- A behind and an in-front screenshot for every object, inspected enlarged.
- Every silhouette over a contrasting colour: no floor pixels, no stray slivers.
- A collision grid drawn over the art.
- Then the layout sweep and journey tests.
