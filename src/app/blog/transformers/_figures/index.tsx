import type { ReactNode } from "react";
import { Tex } from "@/components/math";
import { Alignment } from "./alignment";
import { Architecture } from "./architecture";
import { BlockMap, type BlockStep } from "./block-map";
import { CausalMask } from "./causal-mask";
import { EmbeddingLookup, PositionalEmbedding } from "./embedding";
import { Generation } from "./generation";
import { LayerNorm } from "./layer-norm";
import { Mlp } from "./mlp";
import { HEAD, TOKENS } from "./model";
import { NextToken } from "./next-token";
import { Pages } from "./pages";
import { Predictions, Temperature, Truncation } from "./predictions";
import { BlendProduct, HeadsCombine, ScoresProduct } from "./products";
import { Projection } from "./projection";
import { Relations } from "./relations";
import { ScoresGrid } from "./scores-grid";
import { ScoresToAttention, Softmax } from "./softmax";
import { Tokenizer } from "./tokenizer";
import { ValueBlend } from "./value-blend";

// The figures are interactive, so they run in the browser, but all of their
// mathematics is typeset here on the server and handed to them ready-made.
// What they draw is computed in model.ts, from one small transformer.

const term = (name: "a" | "b", tex: string) => String.raw`\htmlClass{term-${name}}{${tex}}`;

function Figure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure aria-label={label} className="text-[1rem] leading-normal">
      {children}
    </figure>
  );
}

const CLICK_A_TOKEN = "Click a token.";
const TOKEN = "Token";
const STEP = "Step";

/** The model as a function of its input and of its parameters. */
export function InputsAndParameters() {
  return (
    <Figure label="The transformer as a function of its input text and of its parameters, in training and in inference">
      <NextToken
        names={{
          input: <Tex tex={String.raw`\vec{x}`} />,
          parameters: <Tex tex={String.raw`\vec{\theta}`} />,
          loss: <Tex tex="L" />,
        }}
        modes={["Training", "Inference"]}
      />
    </Figure>
  );
}

/** The whole model, and what each token's prediction is made from. */
export function ModelArchitecture() {
  return (
    <Figure label="The path of each token through the model: embedding, the transformer blocks, unembedding, and a predicted next token">
      <Architecture hint={CLICK_A_TOKEN} />
    </Figure>
  );
}

/** The example's vocabulary list, and the input text encoded with it. */
export function VocabularyList() {
  return (
    <Figure label="A vocabulary list of five tokens (1 is, 2 sky, 3 blue, 4 The, 5 a full stop), and the text “The sky is” encoded as the IDs 4, 2, 1">
      <Tokenizer headings={["ID", "Token"]} hint={CLICK_A_TOKEN} />
    </Figure>
  );
}

/** Each token's embedding, looked up as a column of the embedding matrix. */
export function EmbeddingColumns() {
  return (
    <Figure label="Each token’s embedding vector, copied from the column of the embedding matrix that matches its ID">
      <EmbeddingLookup
        names={{ table: <Tex tex="W^E" />, found: <Tex tex="E" /> }}
        hint={CLICK_A_TOKEN}
      />
    </Figure>
  );
}

/** The positional embeddings, added onto the token embeddings. */
export function PositionColumns() {
  return (
    <Figure label="The first columns of the positional embedding matrix, added onto the token embeddings">
      <PositionalEmbedding
        names={{
          embedded: <Tex tex="E" />,
          positions: <Tex tex={String.raw`W^{\text{pos}}`} />,
          sum: <Tex tex={String.raw`X^{\text{in}}`} />,
        }}
        formula={
          <Tex
            display
            tex={String.raw`\mathbf{x}_t^{\text{in}} = ${term("a", String.raw`\mathbf{e}_t`)} + ${term("b", String.raw`\mathbf{w}_t^{\text{pos}}`)}`}
          />
        }
        tokens={TOKEN}
      />
    </Figure>
  );
}

const BLOCK_LABELS: Record<BlockStep, string> = {
  norm1: "the first LayerNorm, which reads the block’s input",
  attention: "the attention block, which reads the normalized token vectors",
  add1: "the attention block’s output being added onto the block’s input",
  norm2: "the second LayerNorm, which reads the token vectors halfway through",
  add2: "the MLP’s output being added onto the token vectors from halfway through",
};

/** One transformer block, with the step that the text has reached marked. */
export function Block({ step }: { step?: BlockStep }) {
  const path = "A transformer block: LayerNorm, attention, an addition, LayerNorm, the MLP, and another addition";
  return <BlockMap step={step} label={step ? `${path}. Marked: ${BLOCK_LABELS[step]}` : path} />;
}

/** LayerNorm on the three token vectors, a step at a time. */
export function NormalizationSteps() {
  return (
    <Figure label="LayerNorm on each of the three token vectors: subtracting its mean, dividing by its spread, then scaling and shifting">
      <LayerNorm
        steps={[
          <Tex key="in" tex={String.raw`\mathbf{x}_t^{\text{in}}`} />,
          <Tex key="mean" tex={String.raw`-\,\mu_t`} />,
          <Tex key="spread" tex={String.raw`\div\,\sigma_t`} />,
          <Tex key="learned" tex={String.raw`\odot\,\boldsymbol{\gamma} + \boldsymbol{\beta}`} />,
        ]}
        names={{
          mean: <Tex tex={String.raw`\mu_t`} />,
          spread: <Tex tex={String.raw`\sigma_t`} />,
        }}
        group={STEP}
      />
    </Figure>
  );
}

/** What one head makes each token of a sentence attend to. */
export function TokenRelations() {
  return (
    <Figure label="A sentence, with arcs from one of its tokens to the earlier tokens that it attends to">
      <Relations heads={1} hint={CLICK_A_TOKEN} />
    </Figure>
  );
}

/** The same sentence, as two different heads relate its tokens. */
export function TwoHeads() {
  return (
    <Figure label="The same sentence in two attention heads, each relating its tokens differently">
      <Relations heads={2} titles={["head 1", "head 2"]} hint={CLICK_A_TOKEN} />
    </Figure>
  );
}

/** A token vector, squashed down into its query, its key and its value. */
export function QueryKeyValue() {
  const vector = (letter: string) => (
    <Tex key={letter} tex={String.raw`\mathbf{${letter}}_t^{(i)}`} />
  );
  return (
    <Figure label="One head’s three matrices turning a token vector into its smaller query, key and value vectors">
      <Projection
        names={{
          input: <Tex tex={String.raw`\mathbf{x}_t`} />,
          weights: [<Tex key="q" tex="W_i^Q" />, <Tex key="k" tex="W_i^K" />, <Tex key="v" tex="W_i^V" />],
          results: [vector("q"), vector("k"), vector("v")],
        }}
        tokens={TOKEN}
      />
    </Figure>
  );
}

/** A query among three keys, and its dot product with each. */
export function DotProducts() {
  return (
    <Figure label="A query vector that can be turned among three key vectors, and its dot product with each of them">
      <Alignment
        names={{
          query: <Tex tex={String.raw`\mathbf{q}`} />,
          score: <Tex tex={String.raw`\mathbf{q}\cdot\mathbf{k}`} />,
        }}
        hint="Drag the query."
      />
    </Figure>
  );
}

/** The scores matrix: every query against every key. */
export function ScoresMatrix() {
  const readouts: Record<string, ReactNode> = {};
  TOKENS.forEach((_, t) =>
    TOKENS.forEach((_, j) => {
      readouts[`${t} ${j}`] = (
        <Tex
          display
          tex={String.raw`S_{${t + 1}${j + 1}} = ${term("a", String.raw`\mathbf{q}_${t + 1}`)} \cdot ${term("b", String.raw`\mathbf{k}_${j + 1}`)}`}
        />
      );
    }),
  );
  return (
    <Figure label="The scores matrix: a row for each token’s query, a column for each token’s key, and their dot product where they meet">
      <ScoresGrid
        readouts={readouts}
        hint="Each row is a token’s query, and each column is a token’s key. Click a score."
      />
    </Figure>
  );
}

const PAGE_LABELS = { tall: "Stacked", pages: "Pages" };
const LAYOUT = "Layout";

/** Every head's queries, keys and values: stacked, and as pages. */
export function HeadPages() {
  const [first, second] = HEAD;
  return (
    <Figure label="The stacked query, key and value matrices, split into one page per head">
      <Pages
        matrices={[
          { name: <Tex tex="Q" />, parts: [first.q, second.q] },
          { name: <Tex tex="K" />, parts: [first.k, second.k] },
          { name: <Tex tex="V" />, parts: [first.v, second.v] },
        ]}
        start="tall"
        labels={PAGE_LABELS}
        group={LAYOUT}
      />
    </Figure>
  );
}

/** The scores matrix as a matrix multiplication. */
export function ScoresAsProduct() {
  return (
    <Figure label="The scores matrix as the product of the queries, laid out as rows, and the keys, laid out as columns">
      <ScoresProduct
        names={{
          queries: <Tex tex={String.raw`Q^{(i)\top}`} />,
          keys: <Tex tex="K^{(i)}" />,
          scores: <Tex tex="S^{(i)}" />,
        }}
        hint="Click a score."
      />
    </Figure>
  );
}

/** The causal mask on a whole sentence. */
export function MaskedAttention() {
  return (
    <Figure label="How much each token of a sentence attends to every token, with the tokens that come after it struck out">
      <CausalMask hint="Click a token on the left." />
    </Figure>
  );
}

/** Softmax on one token's scores. */
export function SoftmaxWeights() {
  return (
    <Figure label="One token’s scores, and the weights that softmax turns them into, which sum to 1">
      <Softmax
        names={{
          scores: <Tex tex="S_{tj}^{(i)}" />,
          weights: <Tex tex="A_{tj}^{(i)}" />,
          divisor: <Tex tex={String.raw`\sqrt{d_{\text{head}}}`} />,
        }}
        hint="Drag to change what the scores are divided by."
      />
    </Figure>
  );
}

/** From the scores matrix to the attention matrix, a step at a time. */
export function AttentionSteps() {
  return (
    <Figure label="A head’s scores matrix being divided, masked and softmaxed into its attention matrix">
      <ScoresToAttention
        steps={[
          <Tex key="scores" tex="S^{(i)}" />,
          <Tex key="divide" tex={String.raw`\div\sqrt{d_{\text{head}}}`} />,
          "mask",
          "softmax",
        ]}
        names={{ scores: <Tex tex="S^{(i)}" />, attention: <Tex tex="A^{(i)}" /> }}
        group={STEP}
      />
    </Figure>
  );
}

/** A token's blend of the value vectors. */
export function BlendOfValues() {
  return (
    <Figure label="The value vectors, scaled by how much a token attends to each and laid end to end, giving its blend">
      <ValueBlend names={{ blend: <Tex tex={String.raw`\mathbf{z}_t^{(i)}`} /> }} tokens={TOKEN} />
    </Figure>
  );
}

/** The blends as a matrix multiplication. */
export function BlendsAsProduct() {
  return (
    <Figure label="The blends as the product of the value matrix and the transposed attention matrix">
      <BlendProduct
        names={{
          values: <Tex tex="V^{(i)}" />,
          weights: <Tex tex={String.raw`A^{(i)\top}`} />,
          blends: <Tex tex="Z^{(i)}" />,
        }}
        tokens={TOKEN}
      />
    </Figure>
  );
}

/** Every head's blends: as pages, and stacked into one tall matrix. */
export function BlendPages() {
  const [first, second] = HEAD;
  return (
    <Figure label="The blends of each head, as pages and stacked into one tall matrix">
      <Pages
        matrices={[{ name: <Tex tex="Z" />, parts: [first.z, second.z] }]}
        start="pages"
        labels={PAGE_LABELS}
        group={LAYOUT}
      />
    </Figure>
  );
}

/** The wide output matrix times the tall matrix of blends. */
export function CombinedHeads() {
  return (
    <Figure label="The wide output matrix times the tall matrix of blends: the sum of every head’s contribution">
      <HeadsCombine
        names={{
          outputs: <Tex tex="W^O" />,
          blends: <Tex tex="Z" />,
          change: <Tex tex={String.raw`\Delta X`} />,
        }}
        formula={
          <Tex
            display
            tex={String.raw`\Delta X = W^O Z = ${term("a", "W_1^O Z^{(1)}")} + ${term("b", "W_2^O Z^{(2)}")}`}
          />
        }
        tokens={TOKEN}
      />
    </Figure>
  );
}

/** The MLP on one token vector. */
export function MlpLayers() {
  return (
    <Figure label="The MLP on one token vector: a larger hidden layer, where some neurons are left at zero, and an output the size of the input">
      <Mlp
        names={{
          input: <Tex tex={String.raw`\mathbf{y}_t`} />,
          hidden: <Tex tex={String.raw`\mathbf{h}_t`} />,
          output: <Tex tex={String.raw`\mathbf{m}_t`} />,
        }}
        tokens={TOKEN}
      />
    </Figure>
  );
}

/** What the model predicts after each input token. */
export function NextTokenPredictions() {
  return (
    <Figure label="The model’s prediction after each input token, over the vocabulary list, as logits and as probabilities">
      <Predictions
        views={[<Tex key="logits" tex="L" />, <Tex key="probabilities" tex="P" />]}
        hint="Each column is one input token’s prediction of the token after it."
        group="Logits or probabilities"
      />
    </Figure>
  );
}

/** The last token's prediction at different temperatures. */
export function TemperatureScale() {
  return (
    <Figure label="The probabilities of the next token at different temperatures">
      <Temperature names={{ temperature: <Tex tex="T" /> }} hint="Drag the temperature." />
    </Figure>
  );
}

/** Top-k and top-p, on a sure prediction and an unsure one. */
export function TopKAndTopP() {
  return (
    <Figure label="Top-k and top-p sampling on two predictions, one that the model is sure of and one that it is not">
      <Truncation
        rules={["All tokens", "Top-k", "Top-p"]}
        captions={["confident", "not so confident"]}
        hint={
          <>
            Here, <Tex tex="k = 3" /> and <Tex tex="p = 0.9" />.
          </>
        }
        group="Which tokens are kept"
      />
    </Figure>
  );
}

/** Generating text, one token at a time. */
export function TokenByToken() {
  return (
    <Figure label="The input text, and the token predicted to come after it, which joins the input for the next round">
      <Generation
        labels={{ next: "Next token", restart: "Start over", end: "end of sequence" }}
      />
    </Figure>
  );
}
