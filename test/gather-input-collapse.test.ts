import assert from "node:assert/strict";
import { test } from "node:test";
import { GatherInputDialog } from "../extensions/lib/gather-input-dialog.ts";

const theme = { fg: (_: string, s: string) => s, bg: (_: string, s: string) => s, bold: (s: string) => s } as any;
const questions = [{ question: "Which one?", header: "Pick", multiSelect: false, options: [{ label: "A", description: "first" }, { label: "B", description: "second" }] }];

test("Alt+O collapses the inline question to one line and restores it with its state", () => {
	const dialog = new GatherInputDialog(questions, theme);
	let done = 0;
	dialog.onDone = () => { done++; };
	dialog.handleInput("\x1b[B"); // move to B
	const open = dialog.render(80);
	assert(open.length > 3);

	dialog.handleInput("\x1bo");
	assert.deepEqual(dialog.render(80), ["1 question hidden · Alt+O to show"]);
	dialog.handleInput("\x1b[111;3:2u"); // Kitty repeat
	dialog.handleInput("\x1b[111;3:3u"); // Kitty release
	assert.equal(dialog.render(80).length, 1, "repeat and release do not toggle");
	dialog.handleInput("\x1b[A"); dialog.handleInput("\r"); dialog.handleInput("\x1b");
	assert.equal(done, 0, "keys do nothing while hidden, Esc included");

	dialog.handleInput("\x1b[111;3u");
	assert.deepEqual(dialog.render(80), open, "the same view comes back, selection kept");
});
