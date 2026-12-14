# Relative Sprites

**Relative Sprites** is a Microsoft MakeCode Arcade extension that lets ordinary Arcade sprites follow other sprites using local (relative) coordinates.

A relative sprite is still a normal `Sprite`. It keeps its normal image, kind, velocity, acceleration, collision settings, effects, visibility, lifespan and other built-in properties. This extension stores extra relationship data alongside the existing sprite rather than replacing the sprite object.

## Features

- Link any existing sprite to another sprite.
- Support multiple children and nested parent-child hierarchies.
- Position a child using relative X/Y coordinates (`rx` and `ry`).
- Give each child its own centre/attachment offset.
- Reparent a sprite without changing its relative coordinates.
- Detach a sprite while preserving its current world position.
- Choose what happens when a parent is destroyed.
- Temporarily disable and re-enable automatic following.
- Keep normal Arcade sprite creation and properties.

## Installation

1. Open [MakeCode Arcade](https://arcade.makecode.com/).
2. Create or open an Arcade project.
3. Open **Extensions** from the toolbox/Advanced area.
4. Import the extension from its GitHub repository URL once it has been published.

For local development, open the extension folder in the MakeCode Arcade editor using its supported project import workflow. The ZIP contains the complete extension source; it is not itself a hosted GitHub extension URL.

## Coordinate system

The extension uses the parent's `x` and `y` as its centre. Positive X points right; positive Y points down.

The child's world position is calculated as:

```text
worldX = parent.x + centreOffsetX + rx
worldY = parent.y + centreOffsetY + ry
```

- **Relative position (`rx`, `ry`)**: the child's local displacement from its attachment centre.
- **Centre offset**: the attachment centre's displacement from the parent's centre.

Changing the centre offset moves the child while leaving `rx` and `ry` unchanged.

## Blocks

All blocks use the extension's dark green colour. The reporter blocks deliberately use the full labels **`[sprite] relative x`** and **`[sprite] relative y`**, rather than the shorter `rx` and `ry`, so their purpose remains clear and users can store their results in their own variables.

### 1. Relationships

#### `make [sprite] relative to [parent]`

Links an existing sprite to a parent. On the first link, the extension calculates the local coordinates from the sprite's current world position, so the sprite does not jump. If the sprite is already relative, its existing `rx`, `ry` and centre offsets are preserved while its parent changes.

Example:

```text
Player is at (50, 50)
Leg is at (60, 60)
make Leg relative to Player
```

The leg starts with `rx = 10` and `ry = 10`.

#### `make [sprite] not relative`

Removes the relationship. The sprite remains at its current world position and becomes independent.

Example: detach a dropped item from the player so it stays where it was dropped.

#### `set [sprite] parent to [parent]`

Changes the parent while preserving the sprite's existing relative coordinates and centre offsets. If used on a sprite that is not yet relative, it creates a relationship without making the sprite jump.

Example: reparent a hand from one body sprite to another. If its relative position was `(3, 3)`, it remains `(3, 3)` relative to the new parent.

### 2. Positioning

#### `set [sprite] relative position to x [x] y [y]`

Sets both relative coordinates.

Example: set a leg to `(10, 5)` to place it 10 pixels right and 5 pixels down from its attachment centre.

#### `change [sprite] relative x by [amount]`

Adds to the relative horizontal coordinate.

Example: change a swinging arm's relative X by `-1` each animation step.

#### `change [sprite] relative y by [amount]`

Adds to the relative vertical coordinate.

Example: change a bouncing accessory's relative Y by `-2`.

#### `set [sprite] relative x to [value]`

Sets only the relative horizontal coordinate.

Example: set a hand's relative X to `8`.

#### `set [sprite] relative y to [value]`

Sets only the relative vertical coordinate.

Example: set a foot's relative Y to `12`.

### 3. Centre offsets

#### `set [sprite] centre offset to x [x] y [y]`

Sets both attachment-centre offsets. This changes the point from which `rx` and `ry` are measured.

Example: give a left leg a centre offset of `(-5, 5)` and a right leg `(5, 5)`.

#### `set [sprite] centre offset x to [value]`

Sets only the horizontal attachment-centre offset.

Example: move the attachment point 8 pixels left of the parent's centre.

#### `set [sprite] centre offset y to [value]`

Sets only the vertical attachment-centre offset.

Example: move the attachment point 6 pixels below the parent's centre.

### 4. Reporters

#### `[sprite] relative x`

Returns the sprite's relative X coordinate as a number. Returns `0` if the sprite has no relationship data.

Example: store the result in a variable named `legRelativeX`.

#### `[sprite] relative y`

Returns the sprite's relative Y coordinate as a number. Returns `0` if the sprite has no relationship data.

Example: store the result in a variable named `legRelativeY`.

#### `parent of [sprite]`

Returns the sprite's parent. Returns `null` when the sprite has no active parent (including a frozen centre after parent destruction).

Example: store the result in a `Sprite` variable to inspect or use the parent.

#### `[sprite] is relative?`

Returns true when the sprite currently follows a live parent, and false when it is independent or following a frozen centre.

Example: use it in an `if` block before changing a relative coordinate.

### 5. Controls

#### `set [sprite] relative positioning [enabled]`

Turns automatic following on or off without deleting the relationship or changing its stored local coordinates. Re-enabling it makes the sprite snap back to its calculated relative position.

Example: disable following during a short animation, then enable it again.

### 6. Parent destruction

#### `set [sprite] parent destruction behaviour [detach / keep centre]`

Sets the behaviour for this particular child when its parent is destroyed.

- **Detach** (default): the child becomes independent at its current world position.
- **Keep centre**: the child's parent's last recorded centre becomes a stationary anchor. The child continues to use its `rx`, `ry` and centre offsets relative to that fixed point. The anchor cannot move because its parent no longer exists.

Example: set a detached-looking visual effect to **keep centre** so it remains positioned around the location where its parent was destroyed.

## Example: a character made from sprites

```text
Create Player
Create LeftLeg
Create RightLeg
Create LeftArm
Create RightArm

make LeftLeg relative to Player
make RightLeg relative to Player
make LeftArm relative to Player
make RightArm relative to Player

set LeftLeg centre offset to x -5 y 5
set RightLeg centre offset to x 5 y 5
set LeftArm centre offset to x -8 y -5
set RightArm centre offset to x 8 y -5

set LeftLeg relative position to x 0 y 0
set RightLeg relative position to x 0 y 0
set LeftArm relative position to x 0 y 0
set RightArm relative position to x 0 y 0
```

Moving `Player` moves all four child sprites. Each limb can still have its own image, kind, effects and other normal sprite settings.

## Important behaviour and current limitations

- **Hierarchy:** a relative sprite can itself be a parent. Parent updates are processed before child updates. Cycles (including making a sprite its own parent) are rejected.
- **Children:** there is no fixed child-count limit in the extension's data model.
- **Reparenting:** `rx`, `ry` and centre offsets are preserved.
- **Rotation:** attachment offsets are not rotated. Rotation-based positioning is not part of this version.
- **Disabled positioning:** the relationship remains stored. Re-enabling following snaps the sprite to its calculated position.
- **Velocity and acceleration:** the original sprite properties remain available. Movement applied to the child between positioning updates is folded into its relative coordinates, so local movement can be retained. As with any extension that continually positions sprites, test physics-heavy behaviour in your target game.
- **Parent destruction:** destruction is detected during the game update. The keep-centre mode uses the parent's last cached position, which can be up to one update behind if the parent is destroyed between update passes.
- **Normal world coordinates:** Arcade's `x` and `y` remain world coordinates. This extension does not add `rx` or `ry` to Arcade's existing property dropdowns; use the two green relative-coordinate reporters instead.
- **Missing relationship:** relative setters do nothing until the sprite has been made relative. The reporters return zero when no relationship data exists.

## Help

### My sprite does not move with its parent

Check that you used `make [sprite] relative to [parent]` and that relative positioning is enabled. Also check that the sprite has not been detached or that its parent has not been destroyed.

### My sprite jumps when I link it

The first `make relative` operation calculates its initial relative position from the two sprites' current world positions. If you want a particular offset, use the relative-position block after linking.

### I want the sprite to attach somewhere other than the parent's centre

Set its centre offset. For example, `(10, 10)` moves the attachment centre 10 pixels right and 10 pixels down from the parent's centre.

### I want to keep the same local offset after changing parents

Use `set [sprite] parent to [parent]`. It deliberately preserves `rx`, `ry` and the centre offsets.

### I want to remove the relationship but keep the sprite where it is

Use `make [sprite] not relative`.

### I want a child to remain around the location of a destroyed parent

Set that child's parent destruction behaviour to **keep centre** before the parent is destroyed.

### The extension does not compile in MakeCode

This source package has not been compiled against your live MakeCode Arcade editor in this environment. If the editor reports an error, copy the complete error text (including the file and line number) and share it so the relevant API or block annotation can be corrected. Do not assume a successful ZIP creation means the extension has passed the Arcade compiler.

## Development

The extension uses the standard MakeCode Arcade extension format. `pxt.json` lists the source and documentation files. The implementation is in `main.ts`.

Useful references:

- [MakeCode Arcade](https://arcade.makecode.com/)
- [Microsoft's Arcade Sprite Data extension](https://github.com/microsoft/arcade-sprite-data) — an example of associating additional data with existing sprites.
- [MakeCode extension project documentation](https://github.com/microsoft/pxt-arcade/blob/master/docs/vscode.md)

## Licence

MIT. See [LICENSE](LICENSE).
