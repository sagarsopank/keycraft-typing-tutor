// A single invisible character gives a soft keyboard something to delete.
export const INPUT_ANCHOR = '\u200b';

export function committedPassageInput(value: string, inputType: string): string[] {
  if (inputType === 'deleteContentBackward') return ['Backspace'];
  // CompositionEnd consumes the final text. Some browsers also send a final input event.
  if (inputType === 'insertFromComposition' || inputType === 'insertCompositionText') return [];
  const text = value.replace(INPUT_ANCHOR, '');
  return Array.from(text);
}
