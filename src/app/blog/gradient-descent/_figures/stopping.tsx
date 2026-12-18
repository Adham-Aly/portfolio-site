"use client";

import { useState, type ReactNode } from "react";
import { Graph, placer } from "../../backpropagation/_figures/graph";
import styles from "./figures.module.css";
import { TRAINING, VALIDATION, predict, train } from "./model";
import { Scrub, curve, position } from "./plot";

const EPOCHS = 400;
// HISTORY[0] is the end of the first epoch.
const HISTORY = train(EPOCHS);
const LAST = EPOCHS - 1;
const BEST = HISTORY.reduce(
  (best, { validation }, epoch) => (validation < HISTORY[best].validation ? epoch : best),
  0,
);

const W = 280;
const H = 210;
const START = 12;
const END = 268;

// The model, and the examples it is fitted to and measured on.
const inputX = position(-1, 1, START, END);
const outputY = position(-1.5, 1.6, H - 10, 10);

// Both losses, epoch by epoch.
const AXIS = 190;
const epochX = position(0, LAST, START, END);
const lossY = position(0, 0.14, AXIS - 12, 26);
const draw = (loss: "training" | "validation") =>
  curve(0, LAST, LAST, (epoch) => [epochX(epoch), lossY(HISTORY[Math.round(epoch)][loss])]);
const TRAINING_PATH = draw("training");
const VALIDATION_PATH = draw("validation");

const at = placer(W, H);

/**
 * One training run, epoch by epoch: the curve the model has learned, beside
 * its loss on the examples it trains on and on the ones held out.
 */
export function Stopping({ hint }: { hint: ReactNode }) {
  const [epoch, setEpoch] = useState(BEST);
  const { weights, training, validation } = HISTORY[epoch];
  const now = epochX(epoch);

  return (
    <div>
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center sm:gap-4">
        <div className="w-full max-w-[17.5rem]">
          <Graph
            width={W}
            height={H}
            lines={
              <>
                <path
                  className={styles.curve}
                  d={curve(-0.92, 0.92, 120, (input) => [
                    inputX(input),
                    outputY(predict(weights, input)),
                  ])}
                />
                {TRAINING.map(([input, label]) => (
                  <circle
                    key={input}
                    className={styles.dot}
                    data-tone="a"
                    cx={inputX(input)}
                    cy={outputY(label)}
                    r={4.6}
                  />
                ))}
                {VALIDATION.map(([input, label]) => (
                  <circle
                    key={input}
                    className={styles.dot}
                    data-tone="b"
                    cx={inputX(input)}
                    cy={outputY(label)}
                    r={3.6}
                  />
                ))}
              </>
            }
          >
            {null}
          </Graph>
        </div>

        <div className="w-full max-w-[17.5rem]">
          <Scrub
            width={W}
            height={H}
            start={START}
            end={END}
            axis={AXIS}
            max={LAST}
            value={epoch}
            onChange={setEpoch}
            label="Epoch"
            valueText={`Epoch ${epoch + 1}: training loss ${training.toFixed(3)}, validation loss ${validation.toFixed(3)}${epoch === BEST ? ", its lowest" : ""}`}
            lines={
              <>
                <line className={styles.axis} x1={START} y1={AXIS} x2={END} y2={AXIS} />
                <line
                  className={styles.guide}
                  data-dashed=""
                  x1={epochX(BEST)}
                  y1={AXIS}
                  x2={epochX(BEST)}
                  y2={28}
                />
                <line
                  className={styles.guide}
                  x1={now}
                  y1={AXIS}
                  x2={now}
                  y2={lossY(Math.max(training, validation))}
                />
                <path className={styles.curve} data-tone="a" d={TRAINING_PATH} />
                <path className={styles.curve} data-tone="b" d={VALIDATION_PATH} />
                <circle className={styles.dot} data-tone="a" cx={now} cy={lossY(training)} r={4.6} />
                <circle
                  className={styles.dot}
                  data-tone="b"
                  cx={now}
                  cy={lossY(validation)}
                  r={3.6}
                />
              </>
            }
            handle={<span className={styles.knob} style={at(now, AXIS)} />}
          >
            <span className={styles.words} style={at(epochX(BEST), 14)}>
              stop here
            </span>
            <span
              className={styles.words}
              data-tone="b"
              style={at(epochX(300), lossY(HISTORY[300].validation) - 20)}
            >
              validation loss
            </span>
            <span
              className={styles.words}
              data-tone="a"
              style={at(epochX(300), lossY(HISTORY[300].training) - 14)}
            >
              training loss
            </span>
          </Scrub>
        </div>
      </div>
      <p className="mt-5 text-center text-[0.875rem] text-muted italic">{hint}</p>
    </div>
  );
}
