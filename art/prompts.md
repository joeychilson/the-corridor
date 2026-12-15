# Art prompts

The Nano Banana 3 prompts behind the title art, backgrounds, props and pickups. Each heading is a file in
[`assets/art`](../assets/art). Where an image was edited afterwards, the edit prompt follows the original.

Two sets live in the code that runs them: the fighters in [`cast.ts`](cast.ts), and the boss portraits, weapons, blood,
hit effects and security camera in [`sheets.ts`](sheets.ts).

The rooms behind the doors (`rooms.webp`) are the one painting whose prompt wasn't saved.

## Title screen

### keyart

```text
Create a breathtaking AAA indie game key visual, wide cinematic 16:9 wallpaper, edge to edge full bleed, NO
title or UI. Gritty adult Korean noir manhwa graphic novel illustration. Confident hand inked angular lines
and expressive dry black brushwork, cel shaded shadows, worn screenprinted texture, fine pen hatching detail,
subtle halftone grain, blacks like spilled ink. Rich luminous deep petrol turquoise/green, blue blacks, warm
bone white, fierce saturated vermilion. High contrast but strongly illuminated, art directed, extraordinary
detail. NOT 3D, not photoreal, no game UI.
View looking straight down a very long, claustrophobic run-down 1980s Korean underground shopping arcade
corridor at night, dramatic one point perspective, vanishing point x=52% y=51%. Bright icy mint fluorescent
bars receding rhythmically across ceiling, tangles of heavy wires and exposed piping. Grimy glazed teal
ceramic tiles half wall, stained plaster, steel doors, dark shop grilles, layers of torn advertisements. At
RIGHT edge a big glowing neon vertical hangul sign "여관" in hot red, a few red neon lights in distance.
Luminous turquoise mist at the far end. Standing at the vanishing point a small gang of 5 ominous men in dark
suits, staggered out at different distances, silhouetted against light, full bodies, reflections. Wet floor
gleaming with long broken turquoise and red reflections, scattered scraps, a few tiny windblown orange sparks.
A sense of tension and menace.
Dominating RIGHT THIRD, centered at x=73%, a single young adult Korean street brawler seen FROM BEHIND, from
mid-thigh up, his wiry athletic body fills 85% canvas height, head near top, cropped through thighs at bottom.
Stands facing down the hall, fists clenched at his sides, turns head just a little left to see a sliver of a
sharp handsome battered profile. Thick shaggy spiky black hair, wet stray strands, rimlit mint. Iconic bright
VERMILION red satin sukajan bomber jacket with black striped cuffs, black collar, creased and scuffed, sleeves
pushed up to elbows, stunning elaborate large ivory roaring tiger head ink embroidery covers the back, no
words. Black pants. Dirty ivory boxing tape wrapped around forearms and fists. Bold black shadows, rich red
folds and graphic bright edge highlights. Absolutely iconic silhouette. Entire LEFT 39% is a much darker
almost black shadowed wall in perspective with sparse glints of light revealing gritty texture, negative space
for typography later, do NOT add any logo, overlay, title, or lettering except environmental signage.
```

### title

```text
A single spectacular custom game title logotype for a gritty street brawler action game. Transparent
background. Text EXACTLY "THE CORRIDOR". Ultra wide lockup: one small word "THE" in vermilion red above the C
and O at top left, then the enormous single unbroken word "CORRIDOR" in warm ivory white. ONLY typography. All
caps. Explosive hand painted thick upright dry brush block letters, leaning forward with lots of energy and
character. Condensed, tall and VERY heavy. Stark jagged torn rough bristle ends, pulled streaks, little
flyaway ink splatters, black dry cracks through white, like punk hardcore album brush lettering. Slightly
ascending baseline, from left low to right high. Scrawled long razor-sharp vivid red brush stroke underline
slashing out under the word. Masterful confident calligraphy, impactful bold silhouette, excellent clear
legibility. Maximize size, but leave enough padding that no bristle is cropped. No shadows, no badges, no
icons, no other letters, no background, no border.
```

### deadend

Reference: `keyart`

```text
Edit this illustration. Remove the group of men standing in the distance. The corridor now ends: a rough wall
of grey cinder blocks with sloppy mortar has been built straight across it, floor to ceiling and wall to wall,
about where the men stood, closing the hallway completely. One flickering fluorescent tube lights the blocks.
A few spare blocks and a dropped trowel lie at its foot. The fighter stands still, shoulders slightly dropped,
looking at the wall. Keep everything else exactly as it is: the same camera, framing and 16:9 crop, the same
black-haired fighter seen from behind in the red tiger jacket in the same place, the same cracked tiles,
cables, fluorescent tubes, puddles, posters and red neon sign on the right edge, the same inked Korean noir
comic style, line weight, teal palette and dark empty left side. No new text, letters, logos or watermark.
```

## Underground

### wall

```text
Make a side scrolling 2.5D arcade brawler GAME BACKGROUND asset. Same world and exquisite hand inked art
direction, details and palette as the attached key art. NO CHARACTERS. Strict flat ORTHOGRAPHIC SIDE ELEVATION
of an entire long section of the side wall of the hallway in the reference. Horizontal panorama. Camera square
perpendicular to the wall, zero perspective, horizontal lines ruler straight. ONLY the wall, from the
baseboard at the very bottom to the very top of the wall at top edge. No floor or ceiling visible! Ratio of
architectural width to height 2.4 to 1. 3.7m tall by 9m wide. NO FOREGROUND, no interface. Dark dilapidated
underground Korean arcade at night. Continuous wall. A grubby closed blue steel double security door inset on
the left third with frosted wired glass panes, a row of dark metal cabinets, a single closed steel shutter of
a tiny pawn shop on the right, battered old Korean signage. Weathered dirty cream plaster with lots of broken
petrol green glazed tile on lower 40 percent, torn scraps of old hand bills, a small red fire box, heavy dark
horizontal pipes and tangled cables overhead. Two intense greenish fluorescent tubes near top, casting pools
of cold turquoise light down the wall, deep pockets of almost black shadow especially on far left and right
edges. Doors reach from bottom edge up to about 65 percent of height. Moody high contrast cinematic, subdued,
graphic comic black shadow shapes, textured screenprint, richly detailed with scratchy ink linework. No other
people, no figures, no silhouettes, no red jacket, no hero. Just the wall front on, fills entire image, no
floor or ceiling.
```

Then edited:

```text
Edit ONLY the electrical boxes and their descending conduits directly beneath the tube light at the horizontal
center. Remove them, cleanly restoring the blank dirty plaster and teal tiled wainscoting of the wall behind.
Leave ALL else unchanged including doors on either side; keep the framing pixel-identical. Orthographic
side-on 2D game environment. Match original illustrated dark Korean noir comic art. No people. No perspective,
no additional elements.
```

### landing

Reference: `wall`

```text
Redraw the whole scene with a different composition in the EXACT same style, same edge heights, same
background world. A locked basement landing outside a room in a shabby Korean private hotel that seems like a
makeshift cell. Grimy peeling jade green walls and matching pale teal tiled wainscoting same height across the
wall. A small old black CRT mounted on a steel bracket showing a snowy empty hallway, intercom speaker and
electrical conduits on left. Center right at 63% across put one closed narrow heavy faded BLUE GREEN room door
with many scratches and little narrow rectangular food hatch near its base, peephole, large old brass number
1024. Keep the last quarter on right clear of all lettering, use aging stained wallpaper and a small ominous
CCTV camera with tiny red light over the door. Same flat orthographic front view of long vertical wall ONLY.
Cold green fluorescent tubes and tangled cables, deep shadows like reference. Continue the wall edge to edge,
no side walls. No floor except bottom 4% like reference. No figures or vending or furniture. Orthographic
side-on 2D game environment. Match original illustrated dark Korean noir comic art. No people. No perspective,
no additional elements.
```

### diner

```text
Create another background for the same game, different location. Use reference for precise orthographic
composition and hand-inked gritty Korean noir graphic novel art style only. Replace the entire wall with a
tiny Korean late night street noodle diner, warm amber lanterns hanging in row, a long open window and counter
with wooden stools and steam, empty narrow kitchen with pots and pans behind it, hand-painted menu boards,
wood slats, green curtains. Strong yellow amber lights. No people. Atmospheric dark inky shadows, pools of
illumination, grime, fine scratchy black pen line work and printed texture. A flat perpendicular elevation
drawing, all horizontal lines exactly parallel. Only a side wall from baseboard exactly at the very bottom
edge to the pipes overhead at the top edge. NO floor NO ceiling NO depth perspective. Architectural height
3.6m x width 9m. No characters, no people, no figures, no foreground, no UI. No border. Fill the entire
panorama.
```

Then edited:

```text
Repair a game background. Edit only the wood slats just to the left of the long open counter on the left.
Remove the hanging wooden menu and the crates immediately below it, restoring the vertical wooden plank wall
behind them. Everything else remains pixel-perfectly aligned, especially door on far right and row of
lanterns. Orthographic side-on 2D game environment. Match original illustrated dark Korean noir comic art. No
people. No perspective, no additional elements.
```

### laundry

```text
Create another background for the same game, different location. Use reference for precise orthographic
composition and hand-inked gritty Korean noir graphic novel art style only. Replace the entire wall with A
dirty 24 hour coin laundry, stacked horizontal rows of pale teal front loading washing machines, an open door
leading into a dark service room, a rusty sink and plastic laundry baskets, strong lime green neon sign in
hangul, sickly green fluorescent lights. Atmospheric dark inky shadows, pools of illumination, grime, fine
scratchy black pen line work and printed texture. A flat perpendicular elevation drawing, all horizontal lines
exactly parallel. Only a side wall from baseboard exactly at the very bottom edge to the pipes overhead at the
top edge. NO floor NO ceiling NO depth perspective. Architectural height 3.6m x width 9m. No characters, no
people, no figures, no foreground, no UI. No border. Fill the entire panorama.
```

Then edited:

```text
Edit ONLY the central space between the first set of washers and the sink. Remove the basket, trolley and low
cabinet there, restore the dirty tiled wall to the floor. Leave the door on the right and all machines and
neon in EXACT same positions. Orthographic side-on 2D game environment. Match original illustrated dark Korean
noir comic art. No people. No perspective, no additional elements.
```

### arcade

```text
Create another background for the same game, different location. Use reference for precise orthographic
composition and hand-inked gritty Korean noir graphic novel art style only. Replace the entire wall with retro
80s arcade, row of coin-op arcade cabinets with screens and CRT TVs, dark voids with ultraviolet blue
lighting, neon violet and electric cyan lit signs, exposed ducts, thin strips of blue light, deep blue tiled
wall with graffiti. Atmospheric dark inky shadows, pools of illumination, grime, fine scratchy black pen line
work and printed texture. A flat perpendicular elevation drawing, all horizontal lines exactly parallel. Only
a side wall from baseboard exactly at the very bottom edge to the pipes overhead at the top edge. NO floor NO
ceiling NO depth perspective. Architectural height 3.6m x width 9m. No characters, no people, no figures, no
foreground, no UI. No border. Fill the entire panorama.
```

Then edited:

```text
Repair a game background. Remove the red wall-mounted change box in the gap at x=67% of the image width, and
the tiny cabinet directly LEFT of the red box. Leave an empty gap of uninterrupted grimy blue tile where they
were all the way down to the bottom edge. Keep the rest, including the machines on either side, in the exact
same pixel positions. Orthographic side-on 2D game environment. Match original illustrated dark Korean noir
comic art. No people. No perspective, no additional elements.
```

## Closed Ward

### clinic

```text
Create another background for the same game, different location. Use reference for precise orthographic
composition and hand-inked gritty Korean noir graphic novel art style only. Replace the entire wall with
ruined deserted hospital surgery ward. Pale blue tiles smeared with trailing red hand prints. Pair of closed
white hospital swing doors with small circular portholes, red cross, a discarded gurney and broken wheel
chair. Ice blue harsh fluorescent lighting. Atmospheric dark inky shadows, pools of illumination, grime, fine
scratchy black pen line work and printed texture. A flat perpendicular elevation drawing, all horizontal lines
exactly parallel. Only a side wall from baseboard exactly at the very bottom edge to the pipes overhead at the
top edge. NO floor NO ceiling NO depth perspective. Architectural height 3.6m x width 9m. No characters, no
people, no figures, no foreground, no UI. No border. Fill the entire panorama.
```

### ward

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with Abandoned Korean hospital ward. A row of eerie
curtained patient cubicles behind broken glass, toppled wheelchairs, glowing cold blue X-rays on illuminated
light boxes. Ghostly white and ice blue. Strict same framing, dark ink outlines, painterly texture, hand drawn
cel shading. Straight-on ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly
the baseboard. Same narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling.
All horizontal lines parallel. No people or UI. Every detail reads clearly without overpowering a character to
be added later.
```

Then edited:

```text
Repair a game background. Move the rightmost X-ray viewer up to the upper wall JUST BELOW the overhead pipes.
Erase the mobile trolley directly underneath that right X-ray. Restore the stained teal tile wainscoting and
aged dirty plaster behind. Keep the corridor identical in every other respect. Do not change the wheelchair or
curtains. Orthographic side-on 2D game environment. Match original illustrated dark Korean noir comic art. No
people. No perspective, no additional elements.
```

### theatre

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with Hospital surgical theatre, huge round surgical lamps
behind glass, cold blue light, stark surgical green, unoccupied operating table. Shadowy, dirty and creepy.
Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC
side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same narrow black
margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines parallel. No
people or UI. Every detail reads clearly without overpowering a character to be added later.
```

Then edited:

```text
Remove ONLY the small glass cupboard, IV pole, hand basin and cables below the small CRT monitors just LEFT of
the small rightmost door. Return this part of the wall to old cracked teal tile and dirty plaster. Leave
everything else exactly in place. Keep all door positions pixel-identical. Orthographic side-on 2D game
environment. Match original illustrated dark Korean noir comic art. No people. No perspective, no additional
elements.
```

## Midnight Club

### neon

```text
Create another background for the same game, different location. Use reference for precise orthographic
composition and hand-inked gritty Korean noir graphic novel art style only. Replace the entire wall with a
seedy karaoke lounge with a stunning large horizontal glowing red neon Hangul sign '노래방' casting red
reflections everywhere, black shopfront with smoked glass doors and windows and slats, glowing hot pink light
inside, disco posters, scarlet brick, a coin vending machine. Atmospheric dark inky shadows, pools of
illumination, grime, fine scratchy black pen line work and printed texture. A flat perpendicular elevation
drawing, all horizontal lines exactly parallel. Only a side wall from baseboard exactly at the very bottom
edge to the pipes overhead at the top edge. NO floor NO ceiling NO depth perspective. Architectural height
3.6m x width 9m. No characters, no people, no figures, no foreground, no UI. No border. Fill the entire
panorama.
```

### karaoke

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a late night vintage karaoke bar with neon RED and
hot pink glowing tiger murals, a little empty glowing bar behind large glass windows. Hanging red lanterns.
Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC
side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same narrow black
margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines parallel. No
people or UI. Every detail reads clearly without overpowering a character to be added later.
```

### lounge

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a seedy late night K-pop vinyl record shop and music
club, purple blacklight neon signage, loudspeakers, posters of girl bands, jukeboxes, violet to hot pink glow.
Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC
side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same narrow black
margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines parallel. No
people or UI. Every detail reads clearly without overpowering a character to be added later.
```

## Skybridge

### station

```text
Create another background for the same game, different location. Use reference for precise orthographic
composition and hand-inked gritty Korean noir graphic novel art style only. Replace the entire wall with grimy
subway platform with closed blue and silver subway train filling the wall, weathered, scratched and
graffitied, lit dark orange through windows into the empty carriage, signage in hangul, yellow black caution
stripes, pipes, cool gray metal glinting under white fluorescent lights. Atmospheric dark inky shadows, pools
of illumination, grime, fine scratchy black pen line work and printed texture. A flat perpendicular elevation
drawing, all horizontal lines exactly parallel. Only a side wall from baseboard exactly at the very bottom
edge to the pipes overhead at the top edge. NO floor NO ceiling NO depth perspective. Architectural height
3.6m x width 9m. No characters, no people, no figures, no foreground, no UI. No border. Fill the entire
panorama.
```

### transit

```text
Draw a game background for an enclosed aerial skybridge at night. Same style and exact orthographic camera
composition as this reference except ONLY draw the bridge's structural frame on transparent alpha: replace the
entire wall with floor-to-ceiling transparent GLASS WINDOW PANES that will show an external view added
separately later. Maximum empty transparent central space. A frame of grimy metal supports, a narrow overhead
strip of pipes, mint tube lighting, hanging cables at top, a narrow dark tiled knee wall baseboard running
along the bottom fifth, thin railing waist high, skinny vertical dark metal mullions and open glass with
TRANSPARENT ALPHA for most (75%) of the canvas. All horizontal lines ruler straight, no perspective. Rich
comic illustration. NO floor, NO ceiling, NO opaque glass, NO city, NO sky, NO curtains, NO people, NO props.
Centered, edge to edge elevation of wall, straight on. Keep empty large window spaces TRANSPARENT.
```

### city

```text
An ultrawide panorama, brutalist 1990s Seoul city skyline on a rainy night as seen from the tenth floor of an
elevated walkway. Full bleed edge to edge game background ONLY showing the city in the distance, NO interior,
NO foreground elements, NO borders, NO person or figure. Beautiful tiny detail. The same gritty sharp high
contrast crime noir Korean comic book art as the reference image. Immersive layers of deep petrol blue-green
atmospheric mist, ink black sleeping apartment towers and neon signage with glowing red hangul, bright moon
behind dark clouds, pinpricks of scattered warm window lights, red aircraft beacons, luminous fog. White
flashes of distant lightning. Rich inky cel-shaded brushwork and fine etched lines, painterly texture. Depth
and splendor. NO characters, ONLY cityscape, NO corridor or frame.
```

## Grand Hotel

### hotel

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a luxury hotel entrance, glossy black marble, richly
detailed gold art deco grid trim, golden elevator doors, symmetric glowing gold sconces, warm amber light and
dark shadows. Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading. Straight-on
ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same
narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines
parallel. No people or UI. Every detail reads clearly without overpowering a character to be added later.
```

### lobby

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with an opulent luxury hotel lobby reception, ornate
glowing golden pendants, black and white veined marble columns, oil painting of mountain ranges, counter and
vintage rows of brass keys. No people. Strict same framing, dark ink outlines, painterly texture, hand drawn
cel shading. Straight-on ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly
the baseboard. Same narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling.
All horizontal lines parallel. No people or UI. Every detail reads clearly without overpowering a character to
be added later.
```

### suite

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with an opulent hotel 1920s gold and black luxury
corridor. Numbered lacquer doors set into intricate black and gold art deco walls, gold light sconces, deep
green tufted velvet couch. Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading.
Straight-on ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the
baseboard. Same narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All
horizontal lines parallel. No people or UI. Every detail reads clearly without overpowering a character to be
added later.
```

## Pressure Works

### furnace

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a rusty boiler room, huge industrial steel furnaces
with orange fire in narrow slits, large gauges and masses of pipes and vents. Black metal shadows. Strict same
framing, dark ink outlines, painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC side
elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same narrow black margins at
top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines parallel. No people or
UI. Every detail reads clearly without overpowering a character to be added later.
```

### plant

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a decrepit industrial generator room, massive
turbine machinery, yellow black hazard paint, rusty orange equipment, caged incandescent light bulbs, deep
black shadows. Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading. Straight-on
ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same
narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines
parallel. No people or UI. Every detail reads clearly without overpowering a character to be added later.
```

### steam

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a vast industrial pumping station, colossal corroded
circular fans, tangles of steel pipes, pressure gauges. Blue steel with orange hazard stripes, steam. Strict
same framing, dark ink outlines, painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC side
elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same narrow black margins at
top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines parallel. No people or
UI. Every detail reads clearly without overpowering a character to be added later.
```

## Flashover

### ashes

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a badly fire damaged diner, everything burned and
scorched, cracked shattered glass and blackened tile. Fire raging inside through broken windows, thick dark
smoke and embers. Black-red-orange glow. Strict same framing, dark ink outlines, painterly texture, hand drawn
cel shading. Straight-on ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly
the baseboard. Same narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling.
All horizontal lines parallel. No people or UI. Every detail reads clearly without overpowering a character to
be added later.
```

### blaze

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with a shopping arcade storefront engulfed in a raging
inferno, intense orange red flames glowing from inside. Smoke licks the ceiling, plumes of sparks, blackened
concrete, fallen signs. Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading.
Straight-on ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the
baseboard. Same narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All
horizontal lines parallel. No people or UI. Every detail reads clearly without overpowering a character to be
added later.
```

### burn

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with The EXACT same wall and storefront as reference but
engulfed in fire, blackened, windows ablaze, partially collapsed ceiling, glowing sparks and smoke.
apocalyptic and brutal. Strict same framing, dark ink outlines, painterly texture, hand drawn cel shading.
Straight-on ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m width 9m, bottom edge is exactly the
baseboard. Same narrow black margins at top and bottom. ZERO floor, no foreground, ZERO visible ceiling. All
horizontal lines parallel. No people or UI. Every detail reads clearly without overpowering a character to be
added later.
```

## The Other Side

### dream

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with surreal nightmare dimension. An impossible wall of
endless Escher stairs and doors, leading to luminous pearl white moons in a vast black void. Blood red rope
bindings, graphic black and white. Moody high contrast, haunting. Strict same framing, dark ink outlines,
painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC side elevation. Wall ONLY, height 3.8m
width 9m, bottom edge is exactly the baseboard. Same narrow black margins at top and bottom. ZERO floor, no
foreground, ZERO visible ceiling. All horizontal lines parallel. No people or UI. Every detail reads clearly
without overpowering a character to be added later.
```

### shrine

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with surreal moonlit Japanese Korean dream. Wall
dissolving into infinite white lilies and a huge vivid crimson sun on a sea of pure black ink behind
silhouettes of broken black pillars and chains. Minimalist black white red, gorgeous. Strict same framing,
dark ink outlines, painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC side elevation. Wall
ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same narrow black margins at top and bottom.
ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines parallel. No people or UI. Every detail
reads clearly without overpowering a character to be added later.
```

### voidwall

Reference: `wall`

```text
Create a completely new side-scroller game environment in exact gritty hand-drawn detailed Korean noir comic
book art style of reference. Replace entire location with surreal wall cracked wide open, enormous glowing
realistic painted tiger eyes looking out of black void through cracks, white dripping ink tendrils and broken
TV sets showing red static, distant infinity. Spectral black white and bright red only. Strict same framing,
dark ink outlines, painterly texture, hand drawn cel shading. Straight-on ORTHOGRAPHIC side elevation. Wall
ONLY, height 3.8m width 9m, bottom edge is exactly the baseboard. Same narrow black margins at top and bottom.
ZERO floor, no foreground, ZERO visible ceiling. All horizontal lines parallel. No people or UI. Every detail
reads clearly without overpowering a character to be added later.
```

## Floor, signs and things to smash

### ground

```text
Paint a square seamless game material diffuse texture tile, in the exact graphic Korean noir comic book
linework style and colors of reference, showing ONLY the wet dark gray-green tiled floor of this corridor,
overhead from directly above looking straight down. Flat orthographic texture, square, perfectly rectilinear,
no perspective or vanishing point, seamless edges. Dark graphite near black dirty concrete square tiles, about
12 by 12 tiles across with worn borders, some cracks, glossy puddles and glints of reflected cool jade
fluorescent lights broken up on the rough wet ground, a FEW scraps of paper, loose grit, little splatters of
ink. Mostly dark. High quality hand drawn ink and cel shaded manhwa art. No people, shadows, no reflection of
people, no feet, no walls, no letters. Floor only.
```

### props

```text
Using the same Korean manhwa game background art style as reference make an asset sheet. Transparent
background, no environment. Draw exactly EIGHT individual slim vertical objects fully isolated from each other
for a 2.5D side scrolling brawler. 4 columns 2 rows of equal width and height. Every cell a tall portrait
rectangle. All are shown straight-on, orthographic, no perspective. Each object same height and centered. No
cast shadows. Bold inked outlines, slightly grimy intricate Korean noir cel shading, deep black shadows, mint
fluorescent highlights from above.
Top row: 1) tall thin structural pillar, rough cracked dark cement with teal tile base and striped black and
yellow hazard stripes. 2) bundle of vertical industrial plumbing pipes clamped together, rusty, one red valve
wheel. 3) a tall vertical luminous vermilion neon sign reading 여관 in a dark signbox. 4) vertical glowing jade
green neon sign reading 사우나 in dark signbox.
Second row: 1) vending machine with blue illuminated shelves full of cans, red kickplate. 2) bright yellow
industrial loot locker with a white medical cross in circle spraypainted on its door. 3) hanging vertical red
Japanese paper lantern with black brush lettering. 4) hanging vertical rectangular double-sided backlit yellow
lightbox sign reading 24시.
Full length. Neatly spaced regular grid, no overlap, fully transparent gaps. No grid lines, no captions, no
floor, no people.
```

Later edit, the lantern:

```text
Edit this image: replace the lettering on the red paper lantern. Remove the three Chinese characters
completely and paint in their place exactly two large Korean Hangul syllables, stacked vertically, in the same
bold black brush calligraphy: "포" on top and "차" below it (the word 포차, a Korean street bar). Nothing else is
written on it. Keep exactly the same position, size, silhouette, camera angle, colors, materials and
hand-inked Korean noir manhwa style with bold black outlines. Transparent background. No new objects, no
shadows, no people.
```

### wreck

Reference: `props`

```text
Same art style as attached. Make a transparent sprite sheet of destructible props for the same corridor game.
EXACT GRID 4 columns 2 rows; eight vertical cut outs equally spaced top to bottom. Each a front elevation no
perspective. Keep full objects inside their cells, no floor, no shadows, no words. Top row four INTACT
objects: 1 the lit red vending machine full of drinks like reference, 2 a narrow wooden standing bookcase full
of junk, 3 narrow shop display window full of porcelain vases lit with turquoise neon, 4 narrow weathered
heavy closed dark blue steel service door with little red square sign. Bottom row DIRECTLY BELOW EACH of the
top row objects, exact same objects aligned at EXACT same scale and proportions but now BROKEN: 1 smashed
vending machine dark unlit with a huge dent and shattered glass and cans hanging out, 2 destroyed bookcase
full of splintered fractured wood, 3 smashed window dark empty with glass fragments still in the frame, 4 same
dark blue steel door now wide open with pitch-black doorway. Transparent background, no overlap, no lines or
letters. No people.
```

### night

Reference: `wreck`

```text
Same hand-inked Korean comic noir style as reference, exactly same layout, same object sizes but replace all
objects. Make a transparent sprite sheet of destructible props for the same corridor game. EXACT GRID 4
columns 2 rows; eight vertical cut outs equally spaced top to bottom. Each a front elevation no perspective.
Keep full objects inside their cells, no floor, no shadows, no words. Top row four INTACT objects: 1 a tall
glass medical cabinet filled with boxes of medical supplies and a green cross. 2 a tall black stack of
nightclub speakers with purple and pink LED strips. 3 a narrow transparent glass partition with a dark metal
rim, completely transparent revealing alpha through the glass and thin diagonal white glints. 4 an ornate gold
and cobalt floor vase on a tall marble pedestal for a luxury hotel. Bottom row DIRECTLY BELOW EACH of the top
row objects, exact same objects aligned at EXACT same scale and proportions but now BROKEN: 1 smashed green
cross medical cabinet with torn labels, broken glass and hanging doors. 2 speakers with torn cones and dark,
broken lights. 3 empty thin frame with a few jagged shards of glass around the edge only. 4 smashed vase lower
half remains on same pedestal with broken edges. Transparent background, no overlap, no people, no words, no
objects from the reference.
```

Later edit, the smashed vending machine in `wreck` and the smashed cabinet here:

```text
Edit this image: show the same two objects after a man was thrown through each of them. Keep exactly the same
position, size, silhouette, camera angle, colors, materials and hand-inked Korean noir manhwa style with bold
black outlines. Transparent background. No new objects, no shadows, no people. Left: the same vending machine,
its upper body still BLUE and its lower body still RED as in the original, the glass front smashed with jagged
shards left around the frame, its light dead, soda cans knocked over on the bent shelves, panels dented.
Right: the same pale grey-green steel medicine cabinet, its glass door smashed with jagged shards left in the
frame and the cracked green cross still partly visible on one hanging shard, the shelves bent, holding ONLY
toppled medicine: white pill bottles, brown glass vials, gauze rolls and crushed medicine boxes. There are NO
soda cans in the cabinet. Both objects keep standing upright on the same feet.
```

### inferno

Reference: `wreck`

```text
Same hand-inked Korean comic noir style as reference, exactly same layout, same object sizes but replace all
objects. Make a transparent sprite sheet of destructible props for the same corridor game. EXACT GRID 4
columns 2 rows; eight vertical cut outs equally spaced top to bottom. Each a front elevation no perspective.
Keep full objects inside their cells, no floor, no shadows, no words. Top row four INTACT objects: 1 a steel
industrial steam cylinder covered in small copper pipes and dials with a red valve wheel. 2 a red
glass-fronted fire hose cabinet with a white fire pictogram and coiled flat hoses inside. 3 a supernatural
glowing red traditional Korean paper lantern on an ornate dark narrow tall floor stand. 4 a gilded full length
mirror in a tall carved black wooden frame with a mysterious ice blue swirling reflection. Bottom row DIRECTLY
BELOW EACH of the top row objects, exact same objects aligned at EXACT same scale and proportions but now
BROKEN: 1 a cracked and buckled steam cylinder with a dial hanging off. 2 smashed fire hose cabinet, uncoiling
red hose. 3 ripped torn paper on a buckled unlit lantern frame. 4 mirror smashed like spiderwebs of cracks
with shards missing and darkness behind. Transparent background, no overlap, no people, no words, no objects
from the reference.
```

### furniture

Reference: `wreck`

```text
Same manhwa art style as attached. Transparent sprite sheet of destructible props for the same corridor game.
EXACT GRID 4 columns 2 rows, eight vertical cut outs equally spaced top to bottom. Each a front elevation no
perspective. Keep full objects inside their cells, no floor, no shadows, no words. Top row four INTACT
objects: 1 narrow old red arcade cabinet lit aqua blue joystick screen with pixelated white tiger, 2 worn
metal electrical panel box on a concrete pillar with yellow triangular warning symbol, 3 tall vintage wooden
grandfather clock with a round brass clock face and long gold pendulum, 4 stack of three old CRT televisions
with blue static, one showing the shadowy silhouette of a single man in a red tracksuit. Bottom row DIRECTLY
BELOW EACH of the top row objects, exact same objects aligned at EXACT same scale and proportions but now
BROKEN: 1 arcade machine dented dark and screen caved in, 2 electrical box exploded open revealing colorful
loose cables, 3 clock heavily splintered wood and twisted pendulum 4 all three TV screens smashed turned off
and dark.
```

## Pickups and cards

### drops

```text
Inventory icons for a Korean noir punk brawler game with the same hand inked manhwa style as reference. Asset
sheet grid of EXACTLY FOUR bold isolated item icons in 2x2 equal square cells, without frames, on transparent
background. AAA quality. Gritty cel shaded ink, rich texture, thick black outlines, graphic chunky stylized
shapes, rim light, readable when small, three quarter views.
Top left: a small RED first aid case with large white cross badge, white latches and dark handle.
Top right: a pair of coiled golden yellow boxing hand wraps, with some trailing ribbons of tape.
Bottom left: a cyan blue energy drink can featuring a dramatic white lightning bolt, black detailing, tilted
20 degrees.
Bottom right: small boxy retro black compact film camera with a bright hot pink flash on top, lens glints
magenta.
No human, no hands, no lettering, no surrounding boxes or borders, no UI, no background, no grid lines, no
shadow underneath. Center each item in its quarter with enough space around for cutting. Show entire object.
```

Later edit, the camera:

```text
A single game pickup icon in exactly the hand-inked style of the reference items (bold black outlines, gritty
cel shading with super bold black shadows, scuffed worn surfaces, crisp graphic shapes, the same lighting from
the upper left): a battered old black 35mm film camera from a 1990s Seoul tabloid photographer, with a big
chrome flash gun mounted on top, the round flash reflector facing front, scratched chrome trim, cracked black
leatherette, a frayed black strap, a strip of grey duct tape wrapped around the grip. Three-quarter view with
the lens pointing toward the lower right. One object only, centered, filling about 80 percent of the frame.
Transparent background. No text, no logos, no brand names, no shadows on the ground, no light effects.
```

### tiger

```text
A dramatic manga attack cut-in panel for this fighter's 'Tiger Rush' special move in an arcade game. An
ultrawide single illustration, artistically cropped like a furious comic insert strip! Extreme closeup on our
hero's bruised handsome face on left half, angry focused eyes looking right, wet spiky black hair whipping in
his face, gritted teeth, sharp dynamic angle slightly diagonal. At right half merging with him, a huge
stylized snarling orange and ivory tiger head lunging to the RIGHT in profile, fangs, piercing yellow eye.
Background speed lines in brilliant scarlet and jet black ink streaks, energetic flying shards and red black
brush stroke effects. Tight panoramic composition, explosive, bold hand inked outlines, graphic cel shading
and high contrast heavy blacks, halftone grain, visceral, premium Korean street noir manhwa cover art like the
reference. NO typography, no text, no logos, no borders. Full bleed.
```

### choices

Reference: `wall`

```text
Create 4 stunning equal rectangular panels in a precise 2 by 2 grid of original first person POV rooms in this
game, rich Korean graphic novel art, noir, inky black shadows and beautiful dramatic lighting. No margins,
frames, no lines or text. Upper left quadrant: looking into jade green lit underground PHARMACY shelves of
medication, red cross first aid case on countertop. Upper right quadrant: into warm golden old underground
boxing gym, big worn hanging punching bag and gloves, light rays through blinds. Lower left quadrant: into
dark blue lit messy back office desk scattered photographs, open safe stacked with cash. Lower right quadrant:
red lit forbidden room, imposing silhouette of a single ominous muscular Korean gangster in a white business
suit, sitting in a chair in deep shadow surrounded by red spotlights, behind him a huge tiger mural. Beautiful
dramatic composition, each cell its own full bleed illustration.
```
