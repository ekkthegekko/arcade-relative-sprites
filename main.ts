/**
 * Relative Sprites for MakeCode Arcade
 *
 * Adds parent/child positioning metadata to ordinary Arcade sprites.
 * The original Sprite objects are never replaced.
 */

namespace relativeSprites {
    const PALETTE = "#176B3A";

    /** Behaviour used when a relative sprite's parent is destroyed. */
    export enum ParentDestructionBehaviour {
        //% block="detach"
        Detach,
        //% block="keep centre"
        KeepCentre
    }

    interface RelativeData {
        sprite: Sprite;
        parent: Sprite;
        rx: number;
        ry: number;
        centreX: number;
        centreY: number;
        enabled: boolean;
        destructionBehaviour: ParentDestructionBehaviour;
        anchored: boolean;
        anchorX: number;
        anchorY: number;
        lastParentX: number;
        lastParentY: number;
        lastAppliedX: number;
        lastAppliedY: number;
        hasApplied: boolean;
    }

    // A simple array is used instead of changing Arcade's Sprite class.
    const relationships: RelativeData[] = [];
    let updateInstalled = false;

    function findIndex(sprite: Sprite): number {
        for (let i = 0; i < relationships.length; i++) {
            if (relationships[i].sprite === sprite) return i;
        }
        return -1;
    }

    function findData(sprite: Sprite): RelativeData {
        const index = findIndex(sprite);
        return index < 0 ? null : relationships[index];
    }

    function isDestroyed(sprite: Sprite): boolean {
        return !sprite || (sprite.flags & sprites.Flag.Destroyed) != 0;
    }

    function addData(data: RelativeData): void {
        const index = findIndex(data.sprite);
        if (index >= 0) relationships[index] = data;
        else relationships.push(data);
        installUpdate();
    }

    function removeData(sprite: Sprite): void {
        const index = findIndex(sprite);
        if (index >= 0) relationships.removeAt(index);
    }

    function wouldCreateCycle(child: Sprite, parent: Sprite): boolean {
        let current = parent;
        // The number of relationships is a safe upper bound. This also protects
        // against a pre-existing malformed chain.
        for (let i = 0; i <= relationships.length; i++) {
            if (current === child) return true;
            const data = findData(current);
            if (!data || data.anchored) return false;
            current = data.parent;
            if (!current) return false;
        }
        return true;
    }

    function installUpdate(): void {
        if (updateInstalled) return;
        updateInstalled = true;
        game.onUpdate(function () {
            // Remove destroyed child sprites, then update the remaining tree.
            for (let i = relationships.length - 1; i >= 0; i--) {
                if (isDestroyed(relationships[i].sprite)) {
                    relationships.removeAt(i);
                }
            }

            const updated: Sprite[] = [];
            for (let i = 0; i < relationships.length; i++) {
                updateOne(relationships[i], updated, 0);
            }
        });
    }

    /**
     * Updates a relationship parent-first. A visited list prevents duplicate
     * work when several children share a parent.
     */
    function updateOne(data: RelativeData, updated: Sprite[], depth: number): void {
        if (depth > relationships.length + 1) return;
        if (updated.indexOf(data.sprite) >= 0) return;

        if (data.anchored) {
            if (data.enabled && !isDestroyed(data.sprite)) {
                syncLocalMovement(data);
                data.sprite.setPosition(
                    data.anchorX + data.centreX + data.rx,
                    data.anchorY + data.centreY + data.ry
                );
                rememberAppliedPosition(data);
            }
            updated.push(data.sprite);
            return;
        }

        if (isDestroyed(data.parent)) {
            // The last cached parent centre is used because the destroyed
            // sprite may no longer be safe to query in later updates.
            if (data.destructionBehaviour == ParentDestructionBehaviour.KeepCentre) {
                data.anchored = true;
                data.anchorX = data.lastParentX;
                data.anchorY = data.lastParentY;
                updateOne(data, updated, depth + 1);
            } else {
                // Detach at the child's current world position.
                removeData(data.sprite);
                updated.push(data.sprite);
            }
            return;
        }

        const parentData = findData(data.parent);
        if (parentData) updateOne(parentData, updated, depth + 1);

        // Cache the parent's most recently observed centre for destruction.
        data.lastParentX = data.parent.x;
        data.lastParentY = data.parent.y;

        if (data.enabled && !isDestroyed(data.sprite)) {
            // Any movement applied by Arcade physics or ordinary sprite code
            // since our previous positioning pass becomes local movement.
            syncLocalMovement(data);
            data.sprite.setPosition(
                data.parent.x + data.centreX + data.rx,
                data.parent.y + data.centreY + data.ry
            );
            rememberAppliedPosition(data);
        }
        updated.push(data.sprite);
    }

    function syncLocalMovement(data: RelativeData): void {
        if (!data.hasApplied) return;
        data.rx += data.sprite.x - data.lastAppliedX;
        data.ry += data.sprite.y - data.lastAppliedY;
    }

    function rememberAppliedPosition(data: RelativeData): void {
        data.lastAppliedX = data.sprite.x;
        data.lastAppliedY = data.sprite.y;
        data.hasApplied = true;
    }

    function createData(sprite: Sprite, parent: Sprite, rx: number, ry: number): RelativeData {
        return {
            sprite: sprite,
            parent: parent,
            rx: rx,
            ry: ry,
            centreX: 0,
            centreY: 0,
            enabled: true,
            destructionBehaviour: ParentDestructionBehaviour.Detach,
            anchored: false,
            anchorX: parent.x,
            anchorY: parent.y,
            lastParentX: parent.x,
            lastParentY: parent.y,
            lastAppliedX: sprite.x,
            lastAppliedY: sprite.y,
            hasApplied: true
        };
    }

    /**
     * Links an existing sprite to a parent without changing its current
     * world position. If it is already relative, its local coordinates stay
     * unchanged and only its parent changes.
     */
    //% block="make $sprite relative to $parent"
    //% sprite.shadow=variables_get
    //% parent.shadow=variables_get
    //% group="Relationships"
    //% weight=100
    //% color=#176B3A
    export function makeRelative(sprite: Sprite, parent: Sprite): void {
        if (!sprite || !parent || sprite === parent || isDestroyed(sprite) || isDestroyed(parent)) return;
        if (wouldCreateCycle(sprite, parent)) return;

        const existing = findData(sprite);
        if (existing) {
            // Preserve rx/ry and centre offsets when changing the parent.
            existing.parent = parent;
            existing.anchored = false;
            existing.anchorX = parent.x;
            existing.anchorY = parent.y;
            existing.lastParentX = parent.x;
            existing.lastParentY = parent.y;
            existing.lastAppliedX = sprite.x;
            existing.lastAppliedY = sprite.y;
            existing.hasApplied = true;
        } else {
            addData(createData(sprite, parent, sprite.x - parent.x, sprite.y - parent.y));
        }
    }

    /** Detaches a sprite and leaves it at its current world position. */
    //% block="make $sprite not relative"
    //% sprite.shadow=variables_get
    //% group="Relationships"
    //% weight=90
    //% color=#176B3A
    export function makeNotRelative(sprite: Sprite): void {
        if (!sprite) return;
        removeData(sprite);
    }

    /** Changes the parent while preserving rx and ry. */
    //% block="set $sprite parent to $parent"
    //% sprite.shadow=variables_get
    //% parent.shadow=variables_get
    //% group="Relationships"
    //% weight=80
    //% color=#176B3A
    export function setParent(sprite: Sprite, parent: Sprite): void {
        if (!sprite || !parent || sprite === parent || isDestroyed(sprite) || isDestroyed(parent)) return;
        if (wouldCreateCycle(sprite, parent)) return;
        let data = findData(sprite);
        if (!data) {
            // If used on an ordinary sprite, establish a relationship without
            // moving it by calculating its initial local coordinates.
            data = createData(sprite, parent, sprite.x - parent.x, sprite.y - parent.y);
            addData(data);
        } else {
            data.parent = parent;
            data.anchored = false;
            data.anchorX = parent.x;
            data.anchorY = parent.y;
            data.lastParentX = parent.x;
            data.lastParentY = parent.y;
            data.lastAppliedX = sprite.x;
            data.lastAppliedY = sprite.y;
            data.hasApplied = true;
        }
    }

    /** Sets both local coordinates. */
    //% block="set $sprite relative position to x: $x y: $y"
    //% sprite.shadow=variables_get
    //% x.defl=0
    //% y.defl=0
    //% group="Positioning"
    //% weight=100
    //% color=#176B3A
    export function setRelativePosition(sprite: Sprite, x: number, y: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.rx = x;
        data.ry = y;
        applyPositionNow(data);
    }

    /** Adds to the local horizontal coordinate. */
    //% block="change $sprite relative x by $amount"
    //% sprite.shadow=variables_get
    //% amount.defl=1
    //% group="Positioning"
    //% weight=90
    //% color=#176B3A
    export function changeRelativeX(sprite: Sprite, amount: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.rx += amount;
        applyPositionNow(data);
    }

    /** Adds to the local vertical coordinate. */
    //% block="change $sprite relative y by $amount"
    //% sprite.shadow=variables_get
    //% amount.defl=1
    //% group="Positioning"
    //% weight=80
    //% color=#176B3A
    export function changeRelativeY(sprite: Sprite, amount: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.ry += amount;
        applyPositionNow(data);
    }

    /** Sets only the local horizontal coordinate. */
    //% block="set $sprite relative x to $value"
    //% sprite.shadow=variables_get
    //% value.defl=0
    //% group="Positioning"
    //% weight=70
    //% color=#176B3A
    export function setRelativeX(sprite: Sprite, value: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.rx = value;
        applyPositionNow(data);
    }

    /** Sets only the local vertical coordinate. */
    //% block="set $sprite relative y to $value"
    //% sprite.shadow=variables_get
    //% value.defl=0
    //% group="Positioning"
    //% weight=60
    //% color=#176B3A
    export function setRelativeY(sprite: Sprite, value: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.ry = value;
        applyPositionNow(data);
    }

    /** Sets the attachment centre offset on both axes. */
    //% block="set $sprite centre offset to x $x y $y"
    //% sprite.shadow=variables_get
    //% x.defl=0
    //% y.defl=0
    //% group="Centre offsets"
    //% weight=100
    //% color=#176B3A
    export function setCentreOffset(sprite: Sprite, x: number, y: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.centreX = x;
        data.centreY = y;
        applyPositionNow(data);
    }

    /** Sets only the horizontal attachment centre offset. */
    //% block="set $sprite centre offset x to $value"
    //% sprite.shadow=variables_get
    //% value.defl=0
    //% group="Centre offsets"
    //% weight=90
    //% color=#176B3A
    export function setCentreOffsetX(sprite: Sprite, value: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.centreX = value;
        applyPositionNow(data);
    }

    /** Sets only the vertical attachment centre offset. */
    //% block="set $sprite centre offset y to $value"
    //% sprite.shadow=variables_get
    //% value.defl=0
    //% group="Centre offsets"
    //% weight=80
    //% color=#176B3A
    export function setCentreOffsetY(sprite: Sprite, value: number): void {
        const data = findData(sprite);
        if (!data) return;
        data.centreY = value;
        applyPositionNow(data);
    }

    /** Returns the sprite's local horizontal coordinate. */
    //% block="$sprite relative x"
    //% sprite.shadow=variables_get
    //% group="Reporters"
    //% weight=100
    //% color=#176B3A
    //% blockId=relative_sprites_relative_x
    export function relativeX(sprite: Sprite): number {
        const data = findData(sprite);
        return data ? data.rx : 0;
    }

    /** Returns the sprite's local vertical coordinate. */
    //% block="$sprite relative y"
    //% sprite.shadow=variables_get
    //% group="Reporters"
    //% weight=90
    //% color=#176B3A
    //% blockId=relative_sprites_relative_y
    export function relativeY(sprite: Sprite): number {
        const data = findData(sprite);
        return data ? data.ry : 0;
    }

    /** Returns the current parent, or null if the sprite is not relative. */
    //% block="parent of $sprite"
    //% sprite.shadow=variables_get
    //% group="Reporters"
    //% weight=80
    //% color=#176B3A
    export function parentOf(sprite: Sprite): Sprite {
        const data = findData(sprite);
        return data && !data.anchored ? data.parent : null;
    }

    /** Reports whether the sprite has an active parent relationship. */
    //% block="$sprite is relative?"
    //% sprite.shadow=variables_get
    //% group="Reporters"
    //% weight=70
    //% color=#176B3A
    export function isRelative(sprite: Sprite): boolean {
        const data = findData(sprite);
        return !!data;
    }

    /** Enables or disables automatic following without deleting the link. */
    //% block="set $sprite relative positioning $enabled"
    //% sprite.shadow=variables_get
    //% enabled.shadow=toggleOnOff
    //% group="Controls"
    //% weight=100
    //% color=#176B3A
    export function setRelativePositioningEnabled(sprite: Sprite, enabled: boolean): void {
        const data = findData(sprite);
        if (!data) return;
        data.enabled = enabled;
        if (enabled) applyPositionNow(data);
    }

    /** Sets what should happen when this sprite's parent is destroyed. */
    //% block="set $sprite parent destruction behaviour $behaviour"
    //% sprite.shadow=variables_get
    //% group="Parent destruction"
    //% weight=100
    //% color=#176B3A
    export function setParentDestructionBehaviour(sprite: Sprite, behaviour: ParentDestructionBehaviour): void {
        const data = findData(sprite);
        if (!data) return;
        data.destructionBehaviour = behaviour;
    }

    function applyPositionNow(data: RelativeData): void {
        if (!data.enabled || isDestroyed(data.sprite)) return;
        let baseX: number;
        let baseY: number;
        if (data.anchored) {
            baseX = data.anchorX;
            baseY = data.anchorY;
        } else if (!isDestroyed(data.parent)) {
            baseX = data.parent.x;
            baseY = data.parent.y;
        } else {
            return;
        }
        data.sprite.setPosition(
            baseX + data.centreX + data.rx,
            baseY + data.centreY + data.ry
        );
        rememberAppliedPosition(data);
    }
}
