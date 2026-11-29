import assert from "node:assert/strict";
import { test } from "node:test";
import type { OverlayHandle, TUI, TuiInputListener } from "@earendil-works/pi-tui";
import { bindQuestionOverlayToggle } from "../extensions/lib/gather-input-dialog.ts";

test("Alt+O hides and restores the same question overlay, consuming Kitty repeats", () => {
	const listeners = new Set<TuiInputListener>();
	let renders = 0;
	let notices = 0;
	const tui = {
		addInputListener(listener: TuiInputListener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		requestRender() { renders++; },
	} as unknown as TUI;
	const handle = {
		hidden: false,
		isHidden() { return this.hidden; },
		setHidden(hidden: boolean) { this.hidden = hidden; },
	} as OverlayHandle & { hidden: boolean };
	const toggle = bindQuestionOverlayToggle(tui, () => { notices++; });
	toggle.setHandle(handle);
	const send = (data: string) => [...listeners].map((listener) => listener(data));

	assert.deepEqual(send("\x1bo"), [{ consume: true }]);
	assert.equal(handle.isHidden(), true);
	assert.equal(notices, 1);
	assert.deepEqual(send("\x1b[111;3:2u"), [{ consume: true }], "repeat is consumed without toggling");
	assert.equal(handle.isHidden(), true);
	assert.deepEqual(send("\x1b[111;3:3u"), [{ consume: true }], "release is consumed without toggling");
	assert.equal(handle.isHidden(), true);
	assert.deepEqual(send("\x1b[111;3u"), [{ consume: true }]);
	assert.equal(handle.isHidden(), false);
	assert.equal(notices, 1, "the hide notice is emitted once");
	assert.equal(renders, 2);

	toggle.dispose();
	assert.equal(listeners.size, 0, "the input listener is removed when the question closes");
});
