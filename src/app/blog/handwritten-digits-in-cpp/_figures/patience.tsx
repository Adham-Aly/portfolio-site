"use client";

import { useState, type ReactNode } from "react";
import gd from "../../gradient-descent/_figures/figures.module.css";
import { Scrub, position } from "../../gradient-descent/_figures/plot";
import styles from "./figures.module.css";
import { VALIDATION_LOSS } from "./run";

const PATIENCE = 5;

// The early stopping in gradientDescent, epoch by epoch: the best epoch so
// far, and how many epochs in a row have gone by without beating it.
type State = { best: number; without: number };
const STATES: State[] = [];
{
  let state: State = { best: 0, without: 0 };
  VALIDATION_LOSS.forEach((loss, epoch) => {
    state =
      epoch === 0 || loss < VALIDATION_LOSS[state.best]
        ? { best: epoch, without: 0 }
        : { best: state.best, without: state.without + 1 };
    STATES.push(state);
  });
}
const LAST = VALIDATION_LOSS.length - 1;
if (STATES[LAST].without !== PATIENCE) {
  throw new Error("The run should end the epoch its patience runs out.");
}

// The run's last forty epochs.
const FIRST = LAST - 39;
const WINDOW = VALIDATION_LOSS.slice(FIRST);

const W = 420;
const H = 236;
const START = 22;
const END = 398;
const AXIS = 214;

const epochX = position(FIRST, LAST, START, END);
// The lowest loss sits high enough for the "best" under it to clear the axis.
const lossY = position(Math.min(...WINDOW), Math.max(...WINDOW), 174, 52);

// The counter, a slot for each epoch of patience.
const SLOT = 13;
const SLOTS_X = END - (PATIENCE - 1) * SLOT;
const SLOTS_Y = 18;

/**
 * The last epochs of a real training run, and the early stopping that ends
 * it: a new best validation loss resets the count, and five epochs in a row
 * without one stop the training, which goes back to the best epoch.
 */
export function Patience({ hint }: { hint: ReactNode }) {
  const [epoch, setEpoch] = useState(LAST);
  const { best, without } = STATES[epoch];
  const stopped = without === PATIENCE;
  const now = epochX(epoch);
  const at = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

  return (
    <div>
      <Scrub
        width={W}
        height={H}
        start={START}
        end={END}
        axis={AXIS}
        max={LAST - FIRST}
        value={epoch - FIRST}
        onChange={(value) => setEpoch(FIRST + value)}
        label="Epoch"
        valueText={`Epoch ${epoch}: ${
          without === 0
            ? "a new best validation loss"
            : `${without} ${without === 1 ? "epoch" : "epochs"} in a row without beating the best, from epoch ${best}`
        }${stopped ? ". Training stops, and goes back to the network from that epoch." : ""}`}
        lines={
          <>
            <line className={gd.axis} x1={START} y1={AXIS} x2={END} y2={AXIS} />
            <line
              className={gd.guide}
              x1={now}
              y1={AXIS}
              x2={now}
              y2={lossY(VALIDATION_LOSS[epoch])}
            />
            {/* The best validation loss so far, which the epochs since must beat. */}
            <line
              className={gd.guide}
              data-dashed=""
              x1={epochX(best)}
              y1={lossY(VALIDATION_LOSS[best])}
              x2={Math.max(now, epochX(best)) + 10}
              y2={lossY(VALIDATION_LOSS[best])}
            />
            {WINDOW.slice(0, epoch - FIRST + 1).map((loss, i) =>
              FIRST + i === best ? null : (
                <circle
                  key={i}
                  className={gd.dot}
                  data-tone="b"
                  cx={epochX(FIRST + i)}
                  cy={lossY(loss)}
                  r={3.4}
                />
              ),
            )}
            <circle className={gd.dot} cx={epochX(best)} cy={lossY(VALIDATION_LOSS[best])} r={5} />

            {Array.from({ length: PATIENCE }, (_, i) => (
              <circle
                key={i}
                className={styles.slot}
                data-full={i < without ? "" : undefined}
                cx={SLOTS_X + i * SLOT}
                cy={SLOTS_Y}
                r={4}
              />
            ))}
          </>
        }
        handle={<span className={gd.knob} style={at(now, AXIS)} />}
      >
        <span className={gd.words} style={{ ...at(SLOTS_X - 12, SLOTS_Y), translate: "-100% -50%" }}>
          patience
        </span>
        {stopped ? (
          <>
            <span className={gd.words} style={at(epochX(LAST), lossY(VALIDATION_LOSS[LAST]) - 22)}>
              stop
            </span>
            <span className={gd.words} style={at(epochX(best), lossY(VALIDATION_LOSS[best]) + 22)}>
              best
            </span>
          </>
        ) : null}
      </Scrub>
      <p className="mt-5 text-center text-[0.875rem] text-muted italic">{hint}</p>
    </div>
  );
}
