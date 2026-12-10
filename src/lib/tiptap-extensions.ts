import Underline from "@tiptap/extension-underline";
import StarterKit from "@tiptap/starter-kit";

const RichStarterKit = StarterKit.extend({
  addExtensions() {
    const baseExtensions = this.parent?.() ?? [];
    return baseExtensions.map((extension) =>
      extension.name === "listItem"
        ? (
            extension as typeof extension & {
              extend: (config: { content: string }) => typeof extension;
            }
          ).extend({
            content: "(paragraph|heading) block*",
          })
        : extension
    );
  },
});

/** Shared TipTap extensions used by both the editor UI and server-side import. */
export function getTipTapExtensions() {
  return [
    RichStarterKit.configure({
      heading: {
        levels: [1, 2, 3],
      },
      bulletList: {
        keepMarks: true,
      },
      orderedList: {
        keepMarks: true,
      },
    }),
    Underline,
  ];
}
