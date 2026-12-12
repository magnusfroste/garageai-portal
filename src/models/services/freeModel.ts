export const isFreeModel = (input: number | null | undefined, output: number | null | undefined) =>
  input != null && output != null && Number(input) === 0 && Number(output) === 0;
