// The post's running example, shared by the server (which typesets its
// formulas) and the browser (which draws it):
//   x = st,  y = s + t,  u = xy,  v = x + 2y,  z = uv

export type Variable = "z" | "u" | "v" | "x" | "y" | "s" | "t";

/** Top to bottom, left to right, as drawn. */
export const VARIABLES: Variable[] = ["z", "u", "v", "x", "y", "s", "t"];

/** Each variable's formula, and its derivative with respect to each input. */
export const FORMULAS: Partial<Record<Variable, { tex: string; locals: [Variable, string][] }>> = {
  z: { tex: "uv", locals: [["u", "v"], ["v", "u"]] },
  u: { tex: "xy", locals: [["x", "y"], ["y", "x"]] },
  v: { tex: "x + 2y", locals: [["x", "1"], ["y", "2"]] },
  x: { tex: "st", locals: [["s", "t"], ["t", "s"]] },
  y: { tex: "s + t", locals: [["s", "1"], ["t", "1"]] },
};

/** The variables a formula is written in terms of (none for s and t). */
export function inputsOf(variable: Variable): Variable[] {
  return FORMULAS[variable]?.locals.map(([input]) => input) ?? [];
}

/** The variables whose formulas use this one directly. */
export function fedBy(variable: Variable): Variable[] {
  return VARIABLES.filter((other) => inputsOf(other).includes(variable));
}
