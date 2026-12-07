import type { ReactNode } from "react";
import { Tex } from "@/components/math";
import { ChainTree, type Leaf, type TreeEdge } from "./chain-tree";
import { FORMULAS, VARIABLES, fedBy } from "./mock-graph";
import { Network, type NetworkLabel } from "./network";
import { VariableGraph } from "./variable-graph";

// The figures are interactive, so they run in the browser, but all of their
// mathematics is typeset here on the server and handed to them ready-made.

const partial = (of: string, by: string) => String.raw`\dfrac{\partial ${of}}{\partial ${by}}`;
const term = (name: "a" | "b" | "late", tex: string) => String.raw`\htmlClass{term-${name}}{${tex}}`;

function each<Key extends string>(keys: readonly Key[], render: (key: Key) => ReactNode) {
  return Object.fromEntries(keys.map((key) => [key, render(key)])) as Record<Key, ReactNode>;
}

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure aria-label={label} className="text-[1rem] leading-normal">
      {children}
    </figure>
  );
}

const names = each(VARIABLES, (variable) => <Tex tex={variable} />);
const barred = each(VARIABLES, (variable) => <Tex tex={String.raw`\bar{${variable}}`} />);

/** The chain rule for z(x, y), x(s, t), y(s, t), built path by path. */
export function ChainRuleTree() {
  const leaves: Leaf[] = ["s", "t"];
  const edges: [TreeEdge, string, string][] = [
    ["zx", "z", "x"],
    ["zy", "z", "y"],
    ["xs", "x", "s"],
    ["xt", "x", "t"],
    ["ys", "y", "s"],
    ["yt", "y", "t"],
  ];
  const path = (through: string, leaf: Leaf) => partial("z", through) + partial(through, leaf);

  return (
    <Figure label="The chain rule drawn as a tree of variables">
      <ChainTree
        nodes={{ z: names.z, x: names.x, y: names.y, s: names.s, t: names.t }}
        edges={Object.fromEntries(
          edges.map(([id, of, by]) => [id, <Tex key={id} tex={partial(of, by)} />]),
        ) as Record<TreeEdge, ReactNode>}
        formulas={each(leaves, (leaf) => (
          <Tex
            display
            tex={`${partial("z", leaf)} = ${term("a", path("x", leaf))} ${term(
              "late",
              `{}+{} ${term("b", path("y", leaf))}`,
            )}`}
          />
        ))}
        hint={
          <>
            Click <Tex tex="s" /> or <Tex tex="t" />.
          </>
        }
      />
    </Figure>
  );
}

const TERMS = ["a", "b"] as const;

/** The example graph: each variable's adjoint, from the variables it feeds. */
export function AdjointGraph() {
  return (
    <Figure label="The adjoint of each variable in the example's computational graph">
      <VariableGraph
        mode="adjoint"
        initial="s"
        names={names}
        barred={barred}
        readouts={each(VARIABLES, (variable) => {
          const sum = fedBy(variable)
            .map((fed, index) =>
              term(TERMS[index], String.raw`\bar{${fed}}\,${partial(fed, variable)}`),
            )
            .join(" + ");
          return <Tex display tex={String.raw`\bar{${variable}} = ${sum || "1"}`} />;
        })}
        hint="Click a variable."
      />
    </Figure>
  );
}

/** The example graph: each node formula, and a local derivative per edge. */
export function LocalDerivativeGraph() {
  const computed = VARIABLES.filter((variable) => FORMULAS[variable]);
  return (
    <Figure label="The local derivatives of each node formula in the example's computational graph">
      <VariableGraph
        mode="local"
        initial="u"
        names={names}
        readouts={each(computed, (variable) => {
          const { tex, locals } = FORMULAS[variable]!;
          return (
            <div className="flex flex-col items-center gap-3 sm:items-start">
              <Tex tex={`${variable} = ${tex}`} />
              {locals.map(([input, value], index) => (
                <Tex
                  key={input}
                  tex={term(TERMS[index], `${partial(variable, input)} = ${value}`)}
                />
              ))}
            </div>
          );
        })}
        hint="Click a variable."
      />
    </Figure>
  );
}

const NETWORK_NAMES: Record<NetworkLabel, ReactNode> = {
  z: <Tex tex="z^l_j" />,
  zBar: <Tex tex={String.raw`\bar{z}^l_j`} />,
  a: <Tex tex="a^l_j" />,
  aBar: <Tex tex={String.raw`\bar{a}^l_j`} />,
  aPrev: <Tex tex="a^{l-1}_k" />,
  aOut: <Tex tex="a^L_j" />,
  b: <Tex tex="b^l_j" />,
  w: <Tex tex="w^l_{jk}" />,
  wNext: <Tex tex="w^{l+1}_{kj}" />,
  zNextBar: <Tex tex={String.raw`\bar{z}^{l+1}_k`} />,
  y: <Tex tex="y_j" />,
};

const COST = <Tex tex="C" />;

/** The network's node formulas, and what each is differentiated against. */
export function NetworkLocalDerivatives() {
  return (
    <Figure label="The local derivatives of a feedforward network's node formulas">
      <Network
        mode="local"
        group="Node formula"
        names={NETWORK_NAMES}
        cost={COST}
        picks={{ z: NETWORK_NAMES.z, a: NETWORK_NAMES.a, C: COST }}
        readouts={{
          z: (
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:gap-x-9">
              <Tex tex={`${partial("z^l_j", "a^{l-1}_k")} = w^l_{jk}`} />
              <Tex tex={`${partial("z^l_j", "w^l_{jk}")} = a^{l-1}_k`} />
              <Tex tex={`${partial("z^l_j", "b^l_j")} = 1`} />
            </div>
          ),
          a: <Tex tex={String.raw`${partial("a^l_j", "z^l_j")} = \sigma'(z^l_j)`} />,
          C: <Tex tex={`${partial("C", "a^L_j")} = a^L_j - y_j`} />,
        }}
      />
    </Figure>
  );
}

/** The five adjoint formulas, each shown where it lives in the network. */
export function NetworkAdjoints() {
  const adjoint = (of: string, from: string) => (
    <Tex display tex={String.raw`\bar{${of[0]}}${of.slice(1)} = ${term("a", from)}`} />
  );
  return (
    <Figure label="The five adjoint formulas of a feedforward network">
      <Network
        mode="adjoint"
        group="Adjoint"
        names={NETWORK_NAMES}
        cost={COST}
        picks={{
          aOut: <Tex tex={String.raw`\bar{a}^L_j`} />,
          z: NETWORK_NAMES.zBar,
          a: NETWORK_NAMES.aBar,
          b: <Tex tex={String.raw`\bar{b}^l_j`} />,
          w: <Tex tex={String.raw`\bar{w}^l_{jk}`} />,
        }}
        readouts={{
          aOut: adjoint("a^L_j", "a^L_j - y_j"),
          z: adjoint("z^l_j", String.raw`\bar{a}^l_j\,\sigma'(z^l_j)`),
          a: adjoint("a^l_j", String.raw`\sum_k \bar{z}^{l+1}_k\,w^{l+1}_{kj}`),
          b: adjoint("b^l_j", String.raw`\bar{z}^l_j`),
          w: adjoint("w^l_{jk}", String.raw`\bar{z}^l_j\,a^{l-1}_k`),
        }}
      />
    </Figure>
  );
}
