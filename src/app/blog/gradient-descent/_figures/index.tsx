import type { ReactNode } from "react";
import { Tex } from "@/components/math";
import { Approaches } from "./approaches";
import { CostCurves } from "./cost-curves";
import { Descent } from "./descent";
import { Stopping } from "./stopping";

// The figures are interactive, so they run in the browser, but all of their
// mathematics is typeset here on the server and handed to them ready-made.

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure aria-label={label} className="text-[1rem] leading-normal">
      {children}
    </figure>
  );
}

const theta = <Tex tex={String.raw`\theta`} />;

/** Three per-example cost functions, and the average of them. */
export function PerExampleCosts() {
  return (
    <Figure label="Three per-example cost functions of one parameter, and the average cost function">
      <CostCurves
        names={{
          theta,
          average: <Tex tex="C" />,
          examples: ["L_1", "L_2", "L_3"].map((name) => (
            <Tex key={name} tex={name} />
          )),
        }}
        hint={<>Drag {theta}.</>}
      />
    </Figure>
  );
}

/** Stepping down the average cost against its gradient. */
export function SteppingDownhill() {
  return (
    <Figure label="Gradient descent on the average cost function of one parameter">
      <Descent
        names={{ theta, cost: <Tex tex="C" />, rate: <Tex tex={String.raw`\eta`} /> }}
        formula={
          <Tex
            display
            tex={String.raw`\theta \leftarrow \theta - \htmlClass{term-b}{\eta}\,\htmlClass{term-a}{\frac{\partial C}{\partial \theta}}`}
          />
        }
        hint={<>Drag {theta} to start somewhere else.</>}
      />
    </Figure>
  );
}

/** Full-batch, mini-batch and stochastic gradient descent, side by side. */
export function ThreeApproaches() {
  const update = (gradient: string) => (
    <Tex
      display
      tex={String.raw`\theta \leftarrow \theta - \eta\,\htmlClass{term-a}{\nabla ${gradient}(\theta)}`}
    />
  );
  return (
    <Figure label="Full-batch, mini-batch and stochastic gradient descent on the same cost function">
      <Approaches
        names={{ full: "Full-batch", mini: "Mini-batch", stochastic: "Stochastic" }}
        formulas={{
          full: update("C"),
          mini: update(String.raw`C_{\mathcal{B}}`),
          stochastic: update("L_i"),
        }}
        axes={{
          theta1: <Tex tex={String.raw`\theta_1`} />,
          theta2: <Tex tex={String.raw`\theta_2`} />,
          loss: <Tex tex="C" />,
        }}
        hint="Each dot is a training example, and each bar is a step."
      />
    </Figure>
  );
}

/** Training loss against validation loss, and the point to stop. */
export function WhenToStop() {
  return (
    <Figure label="A model's fit, training loss and validation loss over the epochs of its training">
      <Stopping hint="Drag through the epochs." />
    </Figure>
  );
}
