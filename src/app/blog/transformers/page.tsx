import type { Metadata } from "next";
import Link from "next/link";
import { Tex, dm, m } from "@/components/math";
import { PostShell } from "@/components/post-shell";
import { getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/seo";
import {
  AttentionSteps,
  BlendOfValues,
  BlendPages,
  BlendsAsProduct,
  Block,
  CombinedHeads,
  DotProducts,
  EmbeddingColumns,
  HeadPages,
  InputsAndParameters,
  MaskedAttention,
  MlpLayers,
  ModelArchitecture,
  NextTokenPredictions,
  NormalizationSteps,
  PositionColumns,
  QueryKeyValue,
  ScoresAsProduct,
  ScoresMatrix,
  SoftmaxWeights,
  TemperatureScale,
  TokenByToken,
  TokenRelations,
  TopKAndTopP,
  TwoHeads,
  VocabularyList,
} from "./_figures";

const post = getPost("transformers")!;
export const metadata: Metadata = postMetadata(post);

// The stacked matrices are set a little looser than KaTeX's default.
const LOOSE = String.raw`\def\arraystretch{1.3}`;

/** Every head's matrices of one kind, stacked, times X: the stacked results. */
function stacked(kind: string) {
  const column = (entry: (head: string) => string) =>
    String.raw`\left[\begin{array}{c}${["1", "2"].map(entry).join(String.raw`\\\hline `)}\\\hline \vdots\\\hline ${entry("h")}\end{array}\right]`;
  return `${LOOSE} W^${kind} X = ${column((head) => `W_${head}^${kind}`)}X = ${column((head) => `${kind}^{(${head})}`)}`;
}

export default function TransformersPost() {
  return (
    <PostShell post={post}>
      <p>
        Transformers are neural networks whose sole purpose is to predict the
        next token given an input sequence of tokens.
      </p>
      <p>
        Just like any other neural network, this is just a composite
        multivariable function. Both the tunable parameters,{" "}
        {m`\vec{\theta}`}, and the actual “inputs”, {m`\vec{x}`}, to the neural
        network, are variables in this composite multivariable function.
      </p>
      <p>
        During training, we treat the tunable parameters as our primary
        inputs, and we treat the training example inputs {m`\vec{x}`} as fixed
        constants. Then we compose this function inside of an additional outer{" "}
        <Link href="/blog/gradient-descent" className="link">
          per-example “loss” function
        </Link>
        , for each training example that we provide.
      </p>
      <p>
        During inference, the tunable parameters are treated as fixed
        constants, and we vary the input examples {m`\vec{x}`}.
      </p>
      <p>
        When provided a sequence of text, the transformer model does one
        thing: it takes in this text as input, and it outputs what it thinks
        is the single most likely token to come next.
      </p>

      <InputsAndParameters />

      <h2>The High-Level Architecture</h2>

      <p>
        The model takes in a list of input tokens, converted to their vector
        embeddings, and “positional” embedding information is added onto each
        token vector depending on its position within the input text.
      </p>
      <p>
        After this, the token vectors all go together (at the same time) into
        the first transformer block of the model, before then repeatedly going
        through the other transformer blocks after that. The number of
        transformer blocks is part of the model architecture choice – so it
        varies from model to model.
      </p>
      <p>
        The input of each transformer block is the output of the previous
        transformer block.
      </p>
      <p>
        Going through each transformer block, each token gets some kind of
        alterations added onto it – but its dimension (so its “shape”) doesn’t
        change.
      </p>
      <p>
        Now, within each transformer block, each token vector goes through two
        steps: a multi-head attention block, and a normal feedforward MLP
        block.
      </p>
      <p>
        Beginning with the attention block: it contains multiple so-called
        “attention heads” (more on this in a second) which each token vector
        enters all at the same time (so they don’t go through the heads one by
        one, but rather all at once in parallel).
      </p>
      <p>
        Each attention head outputs a small “alteration” it would like to make
        to the token vectors that entered it, and then those alterations are
        combined and added all together onto each token vector that went in.
      </p>
      <p>
        After the multi-head attention block, each token vector goes through a
        feedforward MLP layer, which simply applies more alterations to the
        vector, before finally being ready to be outputted by the transformer
        block.
      </p>
      <p>
        After coming out of the last transformer block, each token vector is
        multiplied by an unembedding matrix which transforms each vector such
        that each token vector’s components will now represent a probability
        distribution of what it thinks is the next token that came after it.
        Obviously, when just running the model normally, we care about the
        last token vector’s predictions (because that would be the prediction
        for the actual next token). If we are training the model, then the
        other token vectors’ predictions serve as simple and “free” training
        examples, because we can compare what the model made each token
        “think” came after it versus what actually came after it (because it’s
        in the actual inputted text).
      </p>

      <ModelArchitecture />

      <h2>In-Depth Breakdown of a Single Inference Round</h2>

      <h3>1. Tokenization &amp; Vector Embedding</h3>

      <p>
        Every inference run begins with an input sequence, something like:
        “The sky is ___”. The job of one inference run by the model is to
        output what it thinks are the most likely candidates for the next
        token that should come in the inputted sequence.
      </p>

      <h4>Tokenization &amp; the Vocabulary List</h4>

      <p>
        The model can’t actually read text, so the first step is to split the
        text up into “tokens”, and turn each token into a number (its “ID”).
        The tool that does this is called the “tokenizer”. A token can be a
        whole word, a part of a word, or even just a single character.
      </p>
      <p>
        To do this, the tokenizer has a “vocabulary list”, which is a fixed
        list of every single token that the model knows (it has{" "}
        {m`n_{\text{vocab}}`} tokens in it, and we pick that number
        ourselves). Each token’s ID is simply just its index in that list –
        the number itself doesn’t mean anything. This list is made{" "}
        <strong>
          <em>before</em>
        </strong>{" "}
        training the model (usually by running an algorithm, like byte pair
        encoding, on lots of sample text, which finds the most common tokens),
        and it never changes after that.
      </p>
      <p>
        Note that this sample text{" "}
        <strong>
          <em>isn’t</em>
        </strong>{" "}
        necessarily everything that the model will ever be trained on – it’s
        just a good sample that we choose ourselves. It only needs to be big
        and varied enough to represent the kind of text that the model will
        see (so if we want the model to be good at code, for example, then the
        sample should have code in it too), since that’s what decides which
        tokens end up in the list.
      </p>
      <p>
        So making the list only happens{" "}
        <strong>
          <em>once</em>
        </strong>
        , and it gives us two things: the vocabulary list itself, and a
        “splitting rule” for how to split up any text into tokens from that
        list. These two things together{" "}
        <strong>
          <em>are</em>
        </strong>{" "}
        the tokenizer. Then,{" "}
        <strong>
          <em>every time</em>
        </strong>{" "}
        we give the model an input, we don’t make any new tokens – the
        tokenizer just applies that same splitting rule to split the input up
        into tokens, and looks up the ID of each token from the vocabulary
        list. This is called “encoding” (and going the other way, from IDs
        back to text, is called “decoding”), and there’s nothing learned or
        trained here – it’s just a fixed algorithm that runs the exact same
        way on every input (including on all the text that we train the model
        on).
      </p>
      <p>
        This also means that the input can have words that were never in the
        sample text at all. The tokenizer doesn’t add them to the list – it
        just splits them up into smaller tokens that{" "}
        <strong>
          <em>are</em>
        </strong>{" "}
        already in the list (all the way down to single characters, if it has
        to).
      </p>
      <p>
        Finally, the model and its tokenizer always go together: the model is
        trained using the IDs from that one specific vocabulary list, so we
        can’t just switch to a different tokenizer afterwards, since the same
        ID would then mean a completely different token.
      </p>
      <p>
        So for example, let’s pretend that our vocabulary list only has 5
        tokens:
      </p>

      <VocabularyList />

      <p>
        Then “The sky is” would become the list of IDs {m`(4, 2, 1)`}. (In
        actual code, the IDs would start from 0.)
      </p>

      <h4>Vector Embedding</h4>

      <p>
        Now we need to turn each of these IDs into a vector. We do this using
        the embedding matrix, {m`W^E`}, which is a{" "}
        {m`d_{\text{model}} \times n_{\text{vocab}}`} matrix – so it has one
        column for each token in the vocabulary list. This matrix is{" "}
        <strong>
          <em>trained</em>
        </strong>
        . The {m`d_{\text{model}}`} is the number of dimensions of the
        “embedding space”. We choose it when designing our model’s
        architecture. Large embedding spaces allow for more nuanced meanings
        and understandings and ideas to be encoded – which comes at the cost
        of vastly more computations and complexity for our model.
      </p>
      <p>
        To get the embedding vector of a token, we simply just take the column
        that matches its ID:
      </p>
      {dm`\mathbf{e}_t = \text{column } \text{id}_t \text{ of } W^E`}
      <p>
        There’s no actual matrix multiplication needed here, it’s just a
        lookup.
      </p>
      <p>
        Let’s pretend our embedding space dimension is simply{" "}
        {m`d_{\text{model}}=4`}.
      </p>
      <p>
        Then here’s what this lookup could look like. Doing this for all of
        our tokens at once, and arranging them as the columns of a matrix,{" "}
        {m`E`}, it would look like this (taking columns 4, 2, and 1):
      </p>
      <Tex
        display
        tex={String.raw`W^E = \begin{bmatrix}2&-1&1&1&0\\0&1&2&1&0\\1&0&0&0&1\\3&3&1&1&0\end{bmatrix} \;\longrightarrow\; E = \left[\begin{array}{c|c|c}1&-1&2\\1&1&0\\0&0&1\\1&3&3\end{array}\right]`}
        narrow={String.raw`\begin{gathered}
W^E = \begin{bmatrix}2&-1&1&1&0\\0&1&2&1&0\\1&0&0&0&1\\3&3&1&1&0\end{bmatrix} \\[0.3em]
\downarrow \\[0.3em]
E = \left[\begin{array}{c|c|c}1&-1&2\\1&1&0\\0&0&1\\1&3&3\end{array}\right]
\end{gathered}`}
      />

      <EmbeddingColumns />

      <h4>Positional Embedding</h4>

      <p>
        At this point, nothing tells the model what{" "}
        <strong>
          <em>order</em>
        </strong>{" "}
        the tokens are in: the same token would get the exact same vector no
        matter where it is in the text. To fix this, we have another trained
        matrix, {m`W^{\text{pos}}`}, which has one column for each possible
        position in the text (so it is a{" "}
        {m`d_{\text{model}} \times T_{\text{max}}`} matrix, where{" "}
        {m`T_{\text{max}}`} is the maximum number of tokens that the model can
        take in).
      </p>
      <p>
        The token at position {m`t`} gets column {m`t`} of this matrix added
        onto it:
      </p>
      {dm`\mathbf{x}_t^{\text{in}} = \mathbf{e}_t + \mathbf{w}_t^{\text{pos}}`}
      <p>
        As usual, we do this for all the tokens at once, by just adding the
        first {m`T`} columns of {m`W^{\text{pos}}`} (where {m`T`} is the
        number of input tokens) onto {m`E`}:
      </p>
      <Tex
        display
        tex={String.raw`X^{\text{in}} = E + W^{\text{pos}}_{1:T} = \left[\begin{array}{c|c|c}1&-1&2\\1&1&0\\0&0&1\\1&3&3\end{array}\right] + \left[\begin{array}{c|c|c}0&0&0\\1&0&0\\0&1&1\\0&0&1\end{array}\right] = \left[\begin{array}{c|c|c}1&-1&2\\2&1&0\\0&1&2\\1&3&4\end{array}\right]`}
        narrowUntil="margin"
        narrow={String.raw`\begin{aligned}
&X^{\text{in}} = E + W^{\text{pos}}_{1:T} \\[0.4em]
&= \left[\begin{array}{c|c|c}1&-1&2\\1&1&0\\0&0&1\\1&3&3\end{array}\right] + \left[\begin{array}{c|c|c}0&0&0\\1&0&0\\0&1&1\\0&0&1\end{array}\right] \\[0.4em]
&= \left[\begin{array}{c|c|c}1&-1&2\\2&1&0\\0&1&2\\1&3&4\end{array}\right]
\end{aligned}`}
      />

      <PositionColumns />

      <p>
        This {m`X^{\text{in}}`} matrix is what gets fed into the first
        transformer block.
      </p>
      <p>
        We choose, as part of the model architecture, what is known as{" "}
        {m`d_{\text{model}}`}, which is the dimension of the embedding space
        that the token vectors live in.
      </p>
      <p>
        The length of the positional embedding is what limits the context
        window – because contexts longer than what the positional embedding
        table can provide simply cannot be accepted.
      </p>
      <p>
        Now the following sequence, which is what happens in a transformer
        block, is repeated for each transformer block that we choose for our
        network to have. Furthermore, all the “trained values” mentioned here
        are different for each transformer block as well.
      </p>
      <blockquote>
        Notational clarification: I sometimes, for shorthand, say “token” or
        “token vector” when what I really mean is each token from the input
        sequence’s associated “vector embedding” (which we just calculated
        above). Even after it gets heavily modified by going
        through the transformer blocks, it is ultimately all alterations and
        additions and such that are applied onto that same vector, and even in
        the very last step, we still keep those same “identities” associated
        with the vectors (so what was vector 3 in the original{" "}
        {m`X^{\text{in}}`} matrix continues to be token 3 in the very last,
        final matrix outputted by the model, as we will see).
      </blockquote>

      <h3>2. What Happens in a Transformer Block</h3>

      <p>
        After being embedded, the {m`T`} inputted token vectors are stored in
        the program, and fed into the first transformer block all together, as
        a matrix {m`X`}, where each column of this matrix corresponds to a
        token vector. Remember that the output of each transformer block is
        the input for the transformer block after it, and each one continues
        to follow the same format, outputting (altered) token vectors that can
        be arranged as this kind of matrix {m`X`}.
      </p>

      <Block />

      <h3>a) First Normalization</h3>

      <p>
        As soon as it enters a transformer block, each token vector gets run
        through a normalization function. The type of normalization operation
        varies by architecture, but in our case, we use the “classic” choice,
        known as LayerNorm.
      </p>

      <Block step="norm1" />

      <p>Here’s what it does for each token that goes in.</p>
      <p>
        For any inputted token vector {m`\mathbf{x}_t^{\text{in}}`}, find the
        mean {m`\mu_t`} and the spread {m`\sigma_t`} of its components:
      </p>
      <Tex
        display
        tex={String.raw`\mu_t = \frac{1}{d_{\text{model}}}\sum_{r=1}^{d_{\text{model}}}x_{t,r}^{\text{in}}, \qquad \sigma_t = \sqrt{\frac{1}{d_{\text{model}}}\sum_{r=1}^{d_{\text{model}}}\left(x_{t,r}^{\text{in}} - \mu_t\right)^2}`}
        narrow={String.raw`\begin{gathered}
\mu_t = \frac{1}{d_{\text{model}}}\sum_{r=1}^{d_{\text{model}}}x_{t,r}^{\text{in}}, \\[0.6em]
\sigma_t = \sqrt{\frac{1}{d_{\text{model}}}\sum_{r=1}^{d_{\text{model}}}\left(x_{t,r}^{\text{in}} - \mu_t\right)^2}
\end{gathered}`}
      />
      <p>
        Then subtract the mean, divide by the spread, multiply by a learned
        scale {m`\boldsymbol{\gamma}`}, and add a learned shift{" "}
        {m`\boldsymbol{\beta}`}:
      </p>
      {dm`\mathbf{x}_t = \boldsymbol{\gamma}^{\text{attn}} \odot \frac{\mathbf{x}_t^{\text{in}} - \mu_t}{\sqrt{\sigma_t^2 + \epsilon}} + \boldsymbol{\beta}^{\text{attn}}`}
      <p>
        Here, {m`\odot`} means multiplying entry by entry, and {m`\epsilon`}{" "}
        is a tiny fixed number that prevents dividing by zero (usually
        something along the lines of {m`10^{-5}`} or so). The same learned
        shift {m`\boldsymbol{\beta}^{\text{attn}}`} and the learned scale{" "}
        {m`\boldsymbol{\gamma}^{\text{attn}}`} are applied to each incoming
        token vector.
      </p>
      <p>
        Also, they are learned parameters unique to this specific LayerNorm
        (in this specific transformer block).
      </p>

      <NormalizationSteps />

      <p>
        Since this is done for every single token that’s fed in, in parallel,
        our code does this through the matrix representation, {m`X`}, of the
        token vectors. So the same formula from above gets applied to the
        whole matrix at once:
      </p>
      {dm`X = \boldsymbol{\gamma}^{\text{attn}} \odot \frac{X^{\text{in}} - \boldsymbol{\mu}}{\sqrt{\boldsymbol{\sigma}^2 + \epsilon}} + \boldsymbol{\beta}^{\text{attn}}`}
      <p>
        Here, {m`\boldsymbol{\mu}`} and {m`\boldsymbol{\sigma}`} are row
        vectors with one entry per token, so each column of{" "}
        {m`X^{\text{in}}`} uses its own mean and spread.{" "}
        {m`\boldsymbol{\gamma}^{\text{attn}}`} and{" "}
        {m`\boldsymbol{\beta}^{\text{attn}}`} are column vectors, and the same
        ones get applied to <strong>each column</strong>.
      </p>
      <p>
        This {m`X`} is what every head reads. The un-normalized{" "}
        {m`X^{\text{in}}`} is kept for a later step (which we will see more
        about below).
      </p>

      <h3>b) Multi-Head Attention Block</h3>

      <p>
        Now, the next step after this normalization is to feed the now
        slightly modified input token vectors into the “multi-head attention
        block” for this transformer block.
      </p>

      <Block step="attention" />

      <p>
        The multi-head attention block is made up of multiple separate
        self-attention heads (which is also an architectural choice that we
        make).
      </p>
      <blockquote>
        There’s another type of attention known as “cross-attention” – but
        since the only type we’re working with here are self-attention heads,
        I’ll just refer to them as “attention heads” from now on.
      </blockquote>
      <p>
        Before we go any further: we need to talk about what “attention”
        actually is. What does each “attention head” in the attention block
        even do?
      </p>
      <p>
        Put simply, “attention” is what allows tokens to pick up the “context”
        and semantic meanings from previous tokens. It’s the core part that
        makes the “next-token-prediction” actually work. An attention head
        “asks”{" "}
        <strong>
          <em>each</em>
        </strong>{" "}
        token the same two questions:
      </p>
      <ol>
        <li>
          What questions are you looking to have “answered” about the context
          of the input text so far, up to the point where you are? We call
          these the “queries” of each token.
        </li>
        <li>
          What contextual information or “answers” do you hold that you can
          provide to the other tokens in the text? We call these the “keys”.
          You can think of them (roughly speaking) as the “answers” to the
          questions.
        </li>
      </ol>
      <p>
        I should make it clear right now: every token’s “answer” contributes
        to all the questions asked by the other tokens after it – so we don’t
        do manual “matchmaking”. What we do instead is mathematically devise a
        way (as we will see) that gauges how good of a match different
        query-key pairs really are.
      </p>

      <TokenRelations />

      <p>
        All this, of course, is done using a variety of trained parameters for
        each attention head in the attention block. Through training, each of
        the attention heads, in each of the attention blocks throughout the
        entire model, actually learns their own unique nuanced understandings
        of contextual information and semantic meanings and “relations” between
        tokens. This is why we have multiple attention heads in each
        multi-head attention block (and why we also have multiple transformer
        blocks, each with its own attention block): there are more
        opportunities, more “space” for a deeper, more varied understanding of
        the relationships between tokens that can be trained, which results in
        more sophistication and “intelligent-like” behaviour in the models.
      </p>
      <p>
        So obviously, each attention head does the same thing, but just with
        different trained parameters associated with it. The tokens go into
        all the heads at once, not in sequence; none of the outputs of the
        attention heads depend on each other. They go through the same
        sequence of computations, in parallel, and then get recombined at the
        end, as we will see. So basically each of the individual attention
        heads gets “their say”, and it’s all combined into the consolidated
        output of the multi-head attention block as a whole.
      </p>

      <TwoHeads />

      <p>
        I’ll go over what one head does, and then explain how the outputs of
        those heads are then combined and used.
      </p>

      <h4>Query, Key, Value Vector Computations</h4>

      <p>
        When each token vector goes into an attention head, three computations
        are done with it:
      </p>
      <Tex
        display
        tex={String.raw`\mathbf{q}_t^{(i)} = W_i^Q\mathbf{x}_t, \qquad \mathbf{k}_t^{(i)} = W_i^K\mathbf{x}_t, \qquad \mathbf{v}_t^{(i)} = W_i^V\mathbf{x}_t`}
        narrow={String.raw`\begin{gathered}
\mathbf{q}_t^{(i)} = W_i^Q\mathbf{x}_t, \qquad \mathbf{k}_t^{(i)} = W_i^K\mathbf{x}_t, \\[0.4em]
\mathbf{v}_t^{(i)} = W_i^V\mathbf{x}_t
\end{gathered}`}
      />
      <p>
        Remember that the matrices {m`W_i^Q`}, {m`W_i^K`}, and {m`W_i^V`} are
        unique to each attention head, and are learned during training.
      </p>
      <p>
        The dimensions of the {m`W^Q_i`}, {m`W^K_i`} and {m`W^V_i`} matrices
        are {m`d_{\text{head}} \times d_{\text{model}}`}, because they
        “squash” the embedding vector down into a lower-dimensional space.{" "}
        {m`d_{\text{head}}`} is a value that is chosen as part of the model
        architecture.
      </p>
      <ul>
        <li>
          {m`\mathbf{q}_t^{(i)}`} gives us the query of each token vector,
          which is telling us what that token is “looking for”.
        </li>
        <li>
          {m`\mathbf{k}_t^{(i)}`} gives us the key of each token vector, which
          is telling us what that token is able to “provide” in terms of
          context (so its “answer” to the questions asked by the query
          vectors).
        </li>
        <li>
          {m`\mathbf{v}_t^{(i)}`} tells us “what to take” from a token vector,{" "}
          {m`t`}, when it is a key for another token’s query.
        </li>
      </ul>

      <QueryKeyValue />

      <p>
        So going back to what I said earlier about how attention works, we
        need a mathematical way to know how much “information” each token is
        going to contribute (as determined by its “key” vector) to the other
        tokens in the sequence (who decide “what” they want based on their
        “query”).
      </p>
      <p>
        Remember that we encode the queries and keys as vectors. So we now
        take advantage of a very simple mathematical tool that tells us how
        closely aligned any two vectors are: the dot product.
      </p>
      <p>
        By taking the dot product between any query-key pair, we get a number
        that tells us just how much information the token with the “query” is
        going to take from that other token (the one associated with the “key”
        in question). And of course, later on, we will see exactly how the
        “value vector” for each token comes into the equation – but pretty
        much all it does is dictate{" "}
        <strong>
          <em>what</em>
        </strong>{" "}
        the “giver” actually chooses to give, when it does give information.
        So it’s an extra layer on top of just the “key” of a token, that tells
        us very accurately and precisely the nature of the “information” which
        a token provides to other tokens.
      </p>

      <DotProducts />

      <p>
        In our attention head, after doing all those computations, we can
        arrange things into a nice matrix, called the “scores” matrix:
      </p>

      <ScoresMatrix />

      <p>
        Each entry of this scores matrix is a scalar value{" "}
        {m`S_{tj}=\mathbf{q}_t^{(i)}\cdot \mathbf{k}_j^{(i)}`}. It just tells
        us “how much of a good fit” each key is to every query.
      </p>
      <p>
        We will see the specifics about how we then add all this information
        to the tokens to update their embedding vectors.
      </p>

      <h4>Batching the Query, Key, Value Vector Computations</h4>

      <p>
        Now in order to speed things up, and also take advantage of the fact
        that all these tokens are going into the attention head “at the same
        time” (not waiting on each other), we will go back to looking at the
        token vectors (which we had just layernormed) as a matrix, {m`X`}.
      </p>
      <p>
        Then, for head {m`i`}, we can compute all of the queries, keys, and
        values at once, as columns in three matrices:
      </p>
      <Tex
        display
        tex={String.raw`Q^{(i)} = W_i^Q X = \left[\begin{array}{c|c|c|c}\mathbf{q}_1^{(i)}&\mathbf{q}_2^{(i)}&\cdots&\mathbf{q}_T^{(i)}\end{array}\right]`}
        narrow={String.raw`\begin{aligned}
Q^{(i)} &= W_i^Q X \\[0.3em]
&= \left[\begin{array}{c|c|c|c}\mathbf{q}_1^{(i)}&\mathbf{q}_2^{(i)}&\cdots&\mathbf{q}_T^{(i)}\end{array}\right]
\end{aligned}`}
      />
      <Tex
        display
        tex={String.raw`K^{(i)} = W_i^K X = \left[\begin{array}{c|c|c|c}\mathbf{k}_1^{(i)}&\mathbf{k}_2^{(i)}&\cdots&\mathbf{k}_T^{(i)}\end{array}\right]`}
        narrow={String.raw`\begin{aligned}
K^{(i)} &= W_i^K X \\[0.3em]
&= \left[\begin{array}{c|c|c|c}\mathbf{k}_1^{(i)}&\mathbf{k}_2^{(i)}&\cdots&\mathbf{k}_T^{(i)}\end{array}\right]
\end{aligned}`}
      />
      <Tex
        display
        tex={String.raw`V^{(i)} = W_i^V X = \left[\begin{array}{c|c|c|c}\mathbf{v}_1^{(i)}&\mathbf{v}_2^{(i)}&\cdots&\mathbf{v}_T^{(i)}\end{array}\right]`}
        narrow={String.raw`\begin{aligned}
V^{(i)} &= W_i^V X \\[0.3em]
&= \left[\begin{array}{c|c|c|c}\mathbf{v}_1^{(i)}&\mathbf{v}_2^{(i)}&\cdots&\mathbf{v}_T^{(i)}\end{array}\right]
\end{aligned}`}
      />
      <p>
        This computation is repeated for each head, {m`i = 1, \dots, h`}{" "}
        (where {m`h`} is the number of heads). Every head uses the same{" "}
        {m`X`}, but has its own trained {m`W_i^Q`}, {m`W_i^K`}, and{" "}
        {m`W_i^V`}.
      </p>
      <p>
        Here are the dimensions of each matrix, and what its columns/rows
        denote (where {m`T`} is the number of input tokens):
      </p>
      <div className="ruled-table">
        <table>
          <thead>
            <tr>
              <th scope="col">Matrix</th>
              <th scope="col">Dimensions</th>
              <th scope="col">What the columns/rows denote</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>{m`X`}</td>
              <td>{m`d_{\text{model}} \times T`}</td>
              <td>
                Column {m`t`} is {m`\mathbf{x}_t`}, the (layernormed)
                embedding vector of token {m`t`}
              </td>
            </tr>
            <tr>
              <td>
                {m`W_i^Q`}, {m`W_i^K`}, {m`W_i^V`}
              </td>
              <td>{m`d_{\text{head}} \times d_{\text{model}}`}</td>
              <td>
                Row {m`r`} holds the trained weights that produce component{" "}
                {m`r`} of every query (or key, or value) vector
              </td>
            </tr>
            <tr>
              <td>{m`Q^{(i)}`}</td>
              <td>{m`d_{\text{head}} \times T`}</td>
              <td>
                Column {m`t`} is {m`\mathbf{q}_t^{(i)}`}, the query vector of
                token {m`t`}
              </td>
            </tr>
            <tr>
              <td>{m`K^{(i)}`}</td>
              <td>{m`d_{\text{head}} \times T`}</td>
              <td>
                Column {m`t`} is {m`\mathbf{k}_t^{(i)}`}, the key vector of
                token {m`t`}
              </td>
            </tr>
            <tr>
              <td>{m`V^{(i)}`}</td>
              <td>{m`d_{\text{head}} \times T`}</td>
              <td>
                Column {m`t`} is {m`\mathbf{v}_t^{(i)}`}, the value vector of
                token {m`t`}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        I’ve drawn the vertical bars to indicate the individual vectors that
        make up each matrix (so it is clear that, in the end, the vectors of
        interest are arranged to be the columns of these matrices).
      </p>
      <p>
        This all works thanks to the convenient way that matrix multiplication
        works:
      </p>
      {dm`AB =\begin{bmatrix}A\mathbf{b}_1&A\mathbf{b}_2&\cdots&A\mathbf{b}_n\end{bmatrix}`}
      <p>
        On paper, both approaches are the same – but to the GPU, this is
        faster, because it allows us to batch/parallelize things when doing
        computations.
      </p>
      <p>
        We can optimize things even further, by computing the {m`Q^{(i)}`},{" "}
        {m`K^{(i)}`}, and {m`V^{(i)}`} matrices for{" "}
        <strong>
          <em>all</em>
        </strong>{" "}
        of our heads at once. To do this, all we need to do is just “stack”
        each of the individual heads’ {m`W^{Q}_i`}, {m`W^{K}_i`}, and{" "}
        {m`W^{V}_i`} matrices on top of each other, and then do the same
        matrix multiplication with the {m`X`} matrix; the result will be the
        same {m`Q^{(i)},K^{(i)},V^{(i)}`} matrices, except they will be
        stacked on top of each other in one TALL matrix (which we will split
        in the next step).
      </p>
      <p>All queries:</p>
      <Tex display tex={stacked("Q")} />
      <p>All keys:</p>
      <Tex display tex={stacked("K")} />
      <p>All values:</p>
      <Tex display tex={stacked("V")} />
      <p>
        The stacked {m`W^Q`}, {m`W^K`}, and {m`W^V`} matrices are each{" "}
        {m`(h \cdot d_{\text{head}}) \times d_{\text{model}}`}, and the
        results are each {m`(h \cdot d_{\text{head}}) \times T`}. The columns
        of the results still correspond to the tokens: column {m`t`} is just
        token {m`t`}’s query (or key, or value) vectors from every head,
        stacked on top of each other.
      </p>
      <p>
        At this point in the model, each head’s {m`Q^{(i)}`} matrix needs to
        pair with its corresponding {m`K^{(i)}`} matrix from the same head
        (and likewise with the value matrices). So, in our model’s code, what
        we will do is actually “split” these batched matrices from above
        (splitting along the horizontal bars that I’ve drawn) into {m`h`}{" "}
        separate matrices (one for each head), which we will then proceed to
        arrange on “top” of each other (think of them like “pages”) as a “3D
        Matrix” (aka a 3D tensor):
      </p>
      {dm`\begin{aligned}Q&: \underbrace{Q^{(1)}}_{\text{page }1},\ \underbrace{Q^{(2)}}_{\text{page }2},\ \dots,\ \underbrace{Q^{(h)}}_{\text{page }h}\\[6pt]K&: \underbrace{K^{(1)}}_{\text{page }1},\ \underbrace{K^{(2)}}_{\text{page }2},\ \dots,\ \underbrace{K^{(h)}}_{\text{page }h}\\[6pt]V&: \underbrace{V^{(1)}}_{\text{page }1},\ \underbrace{V^{(2)}}_{\text{page }2},\ \dots,\ \underbrace{V^{(h)}}_{\text{page }h}\end{aligned}`}

      <HeadPages />

      <p>
        Each of these 3D tensors has dimensions{" "}
        {m`(h,\ d_{\text{head}},\ T)`}: there are {m`h`} pages (one for each
        head), and each page is a {m`d_{\text{head}} \times T`} matrix, where
        column {m`t`} is that head’s query (or key, or value) vector for token{" "}
        {m`t`}.
      </p>
      <p>
        We can still “index” into each one of these {m`Q`}, {m`K`}, {m`V`}{" "}
        matrices for a particular head (for example by writing {m`Q^{(i)}`}).
      </p>

      <h4>Computing the Scores Matrix</h4>

      <p>
        Recalling from above, the purpose of the {m`\mathbf{q}^{(i)}_t`} and{" "}
        {m`\mathbf{k}^{(i)}_t`} vectors is to formulate the scores matrix for
        that attention head, via dot product, which represents what this
        attention head thinks are the contextual/semantic “relationships”
        between the different input tokens that it received.
      </p>
      <p>
        Just like before, instead of repeatedly computing{" "}
        {m`S_{tj}^{(i)} = \mathbf{q}_t^{(i)} \cdot \mathbf{k}_j^{(i)}`}, we
        can set this up to be a matrix multiplication.
      </p>
      <p>
        To write this as a matrix multiplication, we need to arrange the query
        vectors as rows in a matrix, and the key vectors as columns. A single
        head’s {m`Q^{(i)}`} and {m`K^{(i)}`} matrices already give us these
        vectors in a matrix – we just have to transpose the {m`Q^{(i)}`}{" "}
        matrix ourselves:
      </p>
      <Tex
        display
        tex={String.raw`S_{tj}^{(i)} = \mathbf{q}_t^{(i)\top}\mathbf{k}_j^{(i)} = \begin{bmatrix}\text{— query of token } t \text{ —}\end{bmatrix}\begin{bmatrix}|\\\text{key of token } j\\|\end{bmatrix}`}
        narrow={String.raw`\begin{aligned}
&S_{tj}^{(i)} = \mathbf{q}_t^{(i)\top}\mathbf{k}_j^{(i)} \\[0.4em]
&= \footnotesize \begin{bmatrix}\text{— query of token } t \text{ —}\end{bmatrix}\begin{bmatrix}|\\\text{key of token } j\\|\end{bmatrix}
\end{aligned}`}
      />
      <p>
        Doing this for all of the tokens at once, here is what head {m`i`}’s
        scores matrix would look like:
      </p>
      <Tex
        display
        tex={String.raw`${LOOSE} S^{(i)} = Q^{(i)\top}K^{(i)} = \underbrace{\left[\begin{array}{c}\mathbf{q}_1^{(i)\top}\\\hline \mathbf{q}_2^{(i)\top}\\\hline \vdots\\\hline \mathbf{q}_T^{(i)\top}\end{array}\right]}_{\text{each row is a query}}\underbrace{\left[\begin{array}{c|c|c|c}\mathbf{k}_1^{(i)}&\mathbf{k}_2^{(i)}&\cdots&\mathbf{k}_T^{(i)}\end{array}\right]}_{\text{each column is a key}} = \begin{bmatrix}S_{11}^{(i)}&S_{12}^{(i)}&\cdots&S_{1T}^{(i)}\\S_{21}^{(i)}&S_{22}^{(i)}&\cdots&S_{2T}^{(i)}\\\vdots&\vdots&\ddots&\vdots\\S_{T1}^{(i)}&S_{T2}^{(i)}&\cdots&S_{TT}^{(i)}\end{bmatrix}`}
        narrowUntil="margin"
        narrow={String.raw`${LOOSE} \begin{aligned}
&S^{(i)} = Q^{(i)\top}K^{(i)} \\[0.4em]
&= \underbrace{\left[\begin{array}{c}\mathbf{q}_1^{(i)\top}\\\hline \mathbf{q}_2^{(i)\top}\\\hline \vdots\\\hline \mathbf{q}_T^{(i)\top}\end{array}\right]}_{\substack{\text{each row}\\ \text{is a query}}}\underbrace{\left[\begin{array}{c|c|c|c}\mathbf{k}_1^{(i)}&\mathbf{k}_2^{(i)}&\cdots&\mathbf{k}_T^{(i)}\end{array}\right]}_{\text{each column is a key}} \\[0.4em]
&= \begin{bmatrix}S_{11}^{(i)}&S_{12}^{(i)}&\cdots&S_{1T}^{(i)}\\S_{21}^{(i)}&S_{22}^{(i)}&\cdots&S_{2T}^{(i)}\\\vdots&\vdots&\ddots&\vdots\\S_{T1}^{(i)}&S_{T2}^{(i)}&\cdots&S_{TT}^{(i)}\end{bmatrix}
\end{aligned}`}
      />

      <ScoresAsProduct />

      <p>
        {m`Q^{(i)\top}`} is a {m`T \times d_{\text{head}}`} matrix, and{" "}
        {m`K^{(i)}`} is a {m`d_{\text{head}} \times T`} matrix, so{" "}
        {m`S^{(i)}`} is a {m`T \times T`} matrix. Row {m`t`} of {m`S^{(i)}`}{" "}
        corresponds to token {m`t`}’s query (so it contains how well every key
        fits that query), and column {m`j`} corresponds to token {m`j`}’s key.
      </p>
      <p>
        Once again, this computation is repeated for each head,{" "}
        {m`i = 1, \dots, h`}.
      </p>
      <p>
        Of course, as we remember from earlier, when we computed the {m`Q`},{" "}
        {m`K`}, {m`V`} matrices, we didn’t store them as separate 2D matrices
        for each head – we “split” them (from how they were laid, stacked on
        top of each other vertically) and instead rearranged them so that each
        individual head’s {m`Q`}, {m`K`}, {m`V`} are stored together as 3D
        matrices (aka 3D “tensors”), like “pages” on top of each other.
      </p>
      <p>
        With that in mind, we can instead quickly compute the {m`S`} matrix
        for each head, and it will once again be laid out in a stacked “page”,
        3D matrix format too:
      </p>
      <Tex
        display
        tex={String.raw`\underbrace{Q^\top}_{(h,\ T,\ d_{\text{head}})} \times \underbrace{K}_{(h,\ d_{\text{head}},\ T)} = \underbrace{S}_{(h,\ T,\ T)} \qquad \text{page } i \text{ of } Q^\top \times \text{page } i \text{ of } K \to \text{page } i \text{ of } S`}
        narrowUntil="margin"
        narrow={String.raw`\begin{gathered}
\underbrace{Q^\top}_{(h,\ T,\ d_{\text{head}})} \times \underbrace{K}_{(h,\ d_{\text{head}},\ T)} = \underbrace{S}_{(h,\ T,\ T)} \\[0.6em]
\text{page } i \text{ of } Q^\top \times \text{page } i \text{ of } K \\[0.2em]
\to \text{page } i \text{ of } S
\end{gathered}`}
      />
      <p>
        Here, {m`Q^\top`} means that we transpose each page of {m`Q`}{" "}
        individually (the pages themselves stay in the same order). The
        result, {m`S`}, has {m`h`} pages (one for each head), where page{" "}
        {m`i`} is that head’s {m`T \times T`} scores matrix, {m`S^{(i)}`}.
      </p>
      <p>
        So that means in the current multi-head attention block for this
        transformer block, our scores matrices are stored as a 3D matrix,
        computed from the already 3D {m`Q^\top`} and {m`K`} tensors.
      </p>
      <p>
        This is all mathematically equivalent, of course, to doing it
        head-by-head on paper, but batching them into 3D matrices like this is
        faster.
      </p>

      <h4>Going from the Scores Matrix to the Attention Matrix</h4>

      <p>
        For each element in the scores matrix of each attention head, we apply
        the following normalization computation, to stop large scores from
        making the softmax put nearly all of its weight on one token:
      </p>
      {dm`\frac{S_{tj}^{(i)}}{\sqrt{d_{\text{head}}}}`}
      <p>
        If you remember what my explanation of attention from earlier on was,
        I talked about how all the tokens contribute “answers” to all the
        other tokens’ questions. Of course, the astute readers might realize
        something off about that, and ask a very good question: does it make
        sense to let tokens receive information from future tokens? In machine
        learning lingo, when a token receives contextual information from
        other tokens, we say that that token is “attending” to those other
        tokens.
      </p>
      <p>
        So should we allow tokens to attend to tokens that come{" "}
        <strong>
          <em>after</em>
        </strong>{" "}
        them?
      </p>
      <p>
        The answer is, obviously, and intuitively, no. We can’t. How can a
        token know about a piece of our inputted text that’s “from the future”
        – that doesn’t even, as far as it is concerned, exist yet? Think about
        when you’re reading: you read sequentially, not “all at once”. The
        same has to be true for our transformer model. So that’s why we have
        to manually apply what is known as a “causal mask” – we deliberately
        make it so that tokens mathematically cannot receive information from
        tokens “in the future” (as in coming after them in the text sequence).
      </p>

      <MaskedAttention />

      <p>
        So after dividing each entry of {m`S^{(i)}`} by{" "}
        {m`\sqrt{d_{\text{head}}}`}, we then apply the causal mask: setting
        every token “cell” where {m`j>t`} to be {m`-\infty`}.
      </p>
      <p>
        So for head {m`i`}, we would end up with a scores matrix that looks
        like this (where each {m`S_{tj}^{(i)}`} that you see here, and from
        this point on, is the updated score, after having been divided by{" "}
        {m`\sqrt{d_{\text{head}}}`}):
      </p>
      <Tex
        display
        tex={String.raw`${LOOSE} S^{(i)} = \begin{bmatrix}S_{11}^{(i)}&-\infty&\cdots&-\infty\\S_{21}^{(i)}&S_{22}^{(i)}&\cdots&-\infty\\\vdots&\vdots&\ddots&\vdots\\S_{T1}^{(i)}&S_{T2}^{(i)}&\cdots&S_{TT}^{(i)}\end{bmatrix}`}
      />
      <p>
        It is still a {m`T \times T`} matrix, where row {m`t`} corresponds to
        token {m`t`}’s query, and column {m`j`} corresponds to token {m`j`}’s
        key.
      </p>
      <p>
        After applying both of these changes to the scores matrix for each
        head, the next step is to turn this into the “attention matrix” by
        applying softmax along each row of these matrices. Softmax turns token{" "}
        {m`t`}’s scores into positive weights that sum to {m`1`}:
      </p>
      {dm`A_{tj}^{(i)} = \frac{e^{S_{tj}^{(i)}}}{\sum_{m=1}^{T}e^{S_{tm}^{(i)}}}`}

      <SoftmaxWeights />

      <p>
        All of the {m`-\infty`} entries become {m`0`} (because{" "}
        {m`e^{-\infty}=0`}), so head {m`i`}’s attention matrix looks like
        this:
      </p>
      <Tex
        display
        tex={String.raw`${LOOSE} A^{(i)} = \begin{bmatrix}A_{11}^{(i)}&0&\cdots&0\\A_{21}^{(i)}&A_{22}^{(i)}&\cdots&0\\\vdots&\vdots&\ddots&\vdots\\A_{T1}^{(i)}&A_{T2}^{(i)}&\cdots&A_{TT}^{(i)}\end{bmatrix}`}
      />
      <p>
        {m`A^{(i)}`} is also a {m`T \times T`} matrix. Row {m`t`} contains
        token {m`t`}’s weights (so how much token {m`t`} “attends to” each of
        the tokens), and each row sums to {m`1`}. Column {m`j`} corresponds to
        the token that is being attended to.
      </p>

      <AttentionSteps />

      <p>
        Of course, the attention matrix still contains the same “information”
        (about the relations between the keys/queries and such) that the
        scores matrix contained. This is just mathematically altered for the
        sake of simplifying our computations, but the deeper purpose of this
        matrix is the same as it was for the raw scores matrix.
      </p>
      <p>
        Once again, this computation is repeated for each head,{" "}
        {m`i = 1, \dots, h`}.
      </p>
      <p>
        In the actual implementation, just as before, we will take advantage
        of the batching we did with the matrices to speed up and parallelize
        computations on the GPU.
      </p>
      <p>
        Starting with our 3D scores matrix (remember: it’s made up of the
        per-head scores matrices stacked in front of each other in 3D), we
        apply the {m`\sqrt{d_{\text{head}}}`} computation, then the masking
        computation, and then finally the softmax computation (along each
        row), to each of the elements in the 3D tensor, all at once (so we do{" "}
        <strong>
          <em>not</em>
        </strong>{" "}
        actually operate on the individual scores matrices, ever, anywhere in
        the implementation – we always operate on the 3D tensors):
      </p>
      {dm`S \xrightarrow{\div\sqrt{d_{\text{head}}}} S \xrightarrow{\text{mask}} S \xrightarrow{\text{softmax}} A`}
      <p>
        This is an {m`(h,\ T,\ T)`} tensor that gets operated on: {m`h`} is
        the number of heads (so there is one page for each head), the first{" "}
        {m`T`} is the number of rows in each page (one for each token’s
        query), and the other {m`T`} is the number of columns in each page
        (one for each token’s key). Its dimensions stay the same through every
        one of these steps.
      </p>
      <p>
        And just as before, we can in fact “index” into a specific head’s
        attention matrix, by doing {m`A^{(i)}`}.
      </p>

      <h4>Extracting the Token Vector Updates from the Attention Matrix</h4>

      <p>
        Each attention matrix (which are all arranged together, each one in
        “front” of the other, in a 3D tensor) now contains, encoded within its
        values, how much each inputted token’s vector should take from each of
        the tokens.
      </p>
      <p>
        This is where the value vectors come into the equation. For each token{" "}
        {m`t`}, in each head of the attention block, we define{" "}
        {m`\mathbf{z}^{(i)}_t`} as a weighted sum of the value vectors (where
        the weights are the attention scores), and it tells us the “blend” of
        how much we will adjust/tune that token’s vector based on how much
        token {m`t`} “attends to” each of the other tokens in the input
        sequence:
      </p>
      {dm`\mathbf{z}_t^{(i)} = \sum_{j=1}^{T}\alpha_{tj}^{(i)}\,\mathbf{v}_j^{(i)}`}
      <p>
        Note that because of our softmax on the scores matrix, the attention
        matrix here has values of {m`\alpha^{(i)}_{tj}=0`} for when {m`j>t`} –
        this is the “masking” at work, and is preventing tokens from being
        updated by “looking ahead” and “attending to” future tokens.
      </p>

      <BlendOfValues />

      <p>
        To speed this up by computing it as a matrix multiplication like
        before, we can lay the value vectors as columns, and the attention
        scores for a certain token {m`t`} as a column:
      </p>
      {dm`\mathbf{z}_t^{(i)} = \begin{bmatrix}\mathbf{v}_1^{(i)}&\mathbf{v}_2^{(i)}&\cdots&\mathbf{v}_T^{(i)}\end{bmatrix}\begin{bmatrix}\alpha_{t1}^{(i)}\\\alpha_{t2}^{(i)}\\\vdots\\\alpha_{tT}^{(i)}\end{bmatrix}`}
      <p>
        Just to help things be more clear: remember that the attention scores
        that we say are “associated” with a certain token are literally just
        the values in the attention matrix that are along the row for that
        specific token (so it would be going along that token’s query vector’s
        row, which becomes a column once we transpose it).
      </p>
      <blockquote>
        In some implementations of transformers, they swap rows and columns –
        so like they might choose to lay out the input token embedding vectors
        as rows, instead of columns, in the {m`X`} matrix, which would mean
        their columns and rows would be reversed from what I’m doing here.
      </blockquote>
      <p>
        This allows us to compute all the {m`\mathbf{z}^{(i)}_t`} values for
        each head, all at once, as a matrix multiplication:
      </p>
      {dm`Z^{(i)} = V^{(i)}A^{(i)\top}`}
      <p>
        Each column of {m`Z^{(i)}`} corresponds to a vector{" "}
        {m`\mathbf{z}^{(i)}_t`}.
      </p>
      <p>
        To see what this looks like in action, we can write out what is inside
        each of these matrices for head {m`i`} (where {m`\alpha_{tj}^{(i)}`}{" "}
        is just the entry {m`A_{tj}^{(i)}`} of the attention matrix):
      </p>
      <Tex
        display
        tex={String.raw`${LOOSE} Z^{(i)} = V^{(i)}A^{(i)\top} = \left[\begin{array}{c|c|c|c}\mathbf{v}_1^{(i)}&\mathbf{v}_2^{(i)}&\cdots&\mathbf{v}_T^{(i)}\end{array}\right]\underbrace{\left[\begin{array}{c|c|c|c}\alpha_{11}^{(i)}&\alpha_{21}^{(i)}&\cdots&\alpha_{T1}^{(i)}\\0&\alpha_{22}^{(i)}&\cdots&\alpha_{T2}^{(i)}\\\vdots&\vdots&\ddots&\vdots\\0&0&\cdots&\alpha_{TT}^{(i)}\end{array}\right]}_{\text{column } t \text{ is token } t\text{'s weights}} = \left[\begin{array}{c|c|c|c}\mathbf{z}_1^{(i)}&\mathbf{z}_2^{(i)}&\cdots&\mathbf{z}_T^{(i)}\end{array}\right]`}
        narrowUntil="wide-margin"
        narrow={String.raw`${LOOSE} \begin{aligned}
&Z^{(i)} = V^{(i)}A^{(i)\top} \\[0.4em]
&= \left[\begin{array}{c|c|c|c}\mathbf{v}_1^{(i)}&\mathbf{v}_2^{(i)}&\cdots&\mathbf{v}_T^{(i)}\end{array}\right] \\[0.4em]
&\quad \times \underbrace{\left[\begin{array}{c|c|c|c}\alpha_{11}^{(i)}&\alpha_{21}^{(i)}&\cdots&\alpha_{T1}^{(i)}\\0&\alpha_{22}^{(i)}&\cdots&\alpha_{T2}^{(i)}\\\vdots&\vdots&\ddots&\vdots\\0&0&\cdots&\alpha_{TT}^{(i)}\end{array}\right]}_{\text{column } t \text{ is token } t\text{'s weights}} \\[0.4em]
&= \left[\begin{array}{c|c|c|c}\mathbf{z}_1^{(i)}&\mathbf{z}_2^{(i)}&\cdots&\mathbf{z}_T^{(i)}\end{array}\right]
\end{aligned}`}
      />

      <BlendsAsProduct />

      <p>
        {m`V^{(i)}`} is a {m`d_{\text{head}} \times T`} matrix, and{" "}
        {m`A^{(i)\top}`} is a {m`T \times T`} matrix, so {m`Z^{(i)}`} is a{" "}
        {m`d_{\text{head}} \times T`} matrix.
      </p>
      <p>
        Once again, this computation is repeated for each head,{" "}
        {m`i = 1, \dots, h`}.
      </p>
      <p>
        To actually compute these {m`Z^{(i)}`} matrices in the implementation
        of the model, just like before, we take advantage of the fact that we
        have already batched both the attention matrices{" "}
        <span className="whitespace-nowrap">({m`A`})</span> and value matrices{" "}
        <span className="whitespace-nowrap">({m`V`})</span> for each attention
        head into “pages” in a 3D tensor – which speeds up computations
        significantly:
      </p>
      <Tex
        display
        tex={String.raw`\underbrace{V}_{(h,\ d_{\text{head}},\ T)} \times \underbrace{A^\top}_{(h,\ T,\ T)} = \underbrace{Z}_{(h,\ d_{\text{head}},\ T)} \qquad \text{page } i \text{ of } V \times \text{page } i \text{ of } A^\top \to \text{page } i \text{ of } Z`}
        narrowUntil="margin"
        narrow={String.raw`\begin{gathered}
\underbrace{V}_{(h,\ d_{\text{head}},\ T)} \times \underbrace{A^\top}_{(h,\ T,\ T)} = \underbrace{Z}_{(h,\ d_{\text{head}},\ T)} \\[0.6em]
\text{page } i \text{ of } V \times \text{page } i \text{ of } A^\top \\[0.2em]
\to \text{page } i \text{ of } Z
\end{gathered}`}
      />
      <p>
        Just like before, {m`A^\top`} means that we transpose each page of{" "}
        {m`A`} individually. The result, {m`Z`}, has {m`h`} pages (one for
        each head), where page {m`i`} is that head’s{" "}
        {m`d_{\text{head}} \times T`} matrix, {m`Z^{(i)}`}.
      </p>

      <h4>Computing &amp; Adding the Results of Each Attention Head</h4>

      <p>
        For each token, the final “delta” that we will actually add onto the
        embedding vector for that token is computed as the following matrix
        multiplication:
      </p>
      {dm`\Delta\mathbf{x}_t = \sum_{i=1}^{h}W_i^O\,\mathbf{z}_t^{(i)}`}
      <p>
        Where {m`W^{O}_i`} is each head’s associated “up” matrix, formally
        called the “output matrix” – it is a{" "}
        {m`d_{\text{model}} \times d_{\text{head}}`} matrix that will bring
        the {m`\mathbf{z}^{(i)}_t`} vector back up to the embedding space
        properly, while also applying further adjustments to it. This matrix
        is{" "}
        <strong>
          <em>trained</em>
        </strong>
        , and each attention head in the attention block has its own
        associated {m`W^{O}_i`} matrix.
      </p>
      <p>
        So {m`\Delta\mathbf{x}_t`} is a sum of the results of this
        matrix-vector computation for each one of the heads’ “contributions”
        to the adjustment to {m`\mathbf{x}_t`}; the individual{" "}
        {m`\mathbf{z}^{(i)}_t`} and {m`W^{O}_i`} computations – all added
        together, to produce the actual, final change that will be added onto
        that token vector {m`\mathbf{x}_t`}.
      </p>
      <p>
        As usual, we could compute the contribution of each individual
        attention head, for all the tokens going into it, as a single matrix
        multiplication, {m`W_i^O Z^{(i)}`}, and then add them all up together.
      </p>
      <p>
        But to speed things up and make it even more computationally
        efficient, we can instead arrange all {m`W^{O}_i`} matrices for each
        head, “shoulder-to-shoulder”, in one “wide” matrix:
      </p>
      {dm`W^{O}=[W^{O}_1, \dots, W^{O}_h]`}
      <p>
        And we will likewise vertically stack the individual {m`Z^{(i)}`}{" "}
        matrices for each head, into one “tall” matrix:
      </p>
      {dm`Z=\begin{bmatrix}Z^{(1)}\\\vdots\\Z^{(h)}\end{bmatrix}`}
      <p>
        Of course, from our previous attention matrix multiplication step, we
        had the {m`Z^{(i)}`} matrices all stored in a 3D tensor {m`Z`} – so
        what we need to do now (exactly like the “splitting the heads” step we
        did before) is split the “pages” (where each page corresponds to a{" "}
        {m`Z^{(i)}`} 2D matrix of an attention head), and write {m`Z`} to
        instead be a “tall” 2D matrix with all the {m`Z^{(i)}`} matrices
        stacked vertically on top of each other.
      </p>
      <p>
        Here’s what that would look like, where each page is a “layer” of the
        original 3D tensor {m`Z`}:
      </p>
      <Tex
        display
        tex={String.raw`${LOOSE} \underbrace{Z^{(1)}}_{\text{page }1},\ \underbrace{Z^{(2)}}_{\text{page }2},\ \dots,\ \underbrace{Z^{(h)}}_{\text{page }h} \;\longrightarrow\; Z = \left[\begin{array}{c}Z^{(1)}\\\hline Z^{(2)}\\\hline \vdots\\\hline Z^{(h)}\end{array}\right]`}
        narrow={String.raw`${LOOSE} \begin{gathered}
\underbrace{Z^{(1)}}_{\text{page }1},\ \underbrace{Z^{(2)}}_{\text{page }2},\ \dots,\ \underbrace{Z^{(h)}}_{\text{page }h} \\[0.3em]
\downarrow \\[0.3em]
Z = \left[\begin{array}{c}Z^{(1)}\\\hline Z^{(2)}\\\hline \vdots\\\hline Z^{(h)}\end{array}\right]
\end{gathered}`}
      />

      <BlendPages />

      <p>
        So {m`Z`} goes from being an {m`(h,\ d_{\text{head}},\ T)`} tensor, to
        being an {m`(h \cdot d_{\text{head}}) \times T`} matrix. Its columns
        still correspond to the tokens: column {m`t`} is just token {m`t`}’s{" "}
        {m`\mathbf{z}_t^{(i)}`} vectors from every head, stacked on top of
        each other.
      </p>
      <p>
        Now with this tall, 2D matrix in hand, we can multiply the “wide”{" "}
        {m`W^{O}`} matrix and the “tall” {m`Z`} matrix together to get{" "}
        {m`\Delta X`}:
      </p>
      {dm`\Delta X = W^O Z`}
      <p>
        It should be clear by now that, in practice, we will never actually
        store, or train, the per-head {m`W^{O}_i`} matrices – instead we will
        just store and train one wide {m`W^O`} matrix per multi-head attention
        block in each transformer block. This will give the same result
        mathematically, and is much faster. Obviously, its dimensions will be{" "}
        {m`d_{\text{model}}`} rows and {m`h \cdot d_{\text{head}}`} columns.
      </p>
      <p>
        Here’s what that would look like when we write out what is inside each
        matrix:
      </p>
      <Tex
        display
        tex={String.raw`${LOOSE} \Delta X = W^O Z = \left[\begin{array}{c|c|c|c}W_1^O&W_2^O&\cdots&W_h^O\end{array}\right]\left[\begin{array}{c}Z^{(1)}\\\hline Z^{(2)}\\\hline \vdots\\\hline Z^{(h)}\end{array}\right] = \sum_{i=1}^{h}W_i^O Z^{(i)} = \left[\begin{array}{c|c|c|c}\Delta\mathbf{x}_1&\Delta\mathbf{x}_2&\cdots&\Delta\mathbf{x}_T\end{array}\right]`}
        narrowUntil="wide-margin"
        narrow={String.raw`${LOOSE} \begin{aligned}
&\Delta X = W^O Z \\[0.4em]
&= \left[\begin{array}{c|c|c|c}\!\!W_1^O&W_2^O&\cdots&W_h^O\!\!\end{array}\right]\left[\begin{array}{c}Z^{(1)}\\\hline Z^{(2)}\\\hline \vdots\\\hline Z^{(h)}\end{array}\right] \\[0.4em]
&= \sum_{i=1}^{h}W_i^O Z^{(i)} \\[0.4em]
&= \left[\begin{array}{c|c|c|c}\Delta\mathbf{x}_1&\Delta\mathbf{x}_2&\cdots&\Delta\mathbf{x}_T\end{array}\right]
\end{aligned}`}
      />

      <CombinedHeads />

      <p>
        As you can see, this one matrix multiplication already does the adding
        up of every head’s contribution for us. {m`\Delta X`} is a{" "}
        {m`d_{\text{model}} \times T`} matrix (the same dimensions as{" "}
        {m`X^{\text{in}}`}), where column {m`t`} is {m`\Delta\mathbf{x}_t`},
        the change that will be added onto token {m`t`}’s vector.
      </p>
      <p>
        The final step is that we want to add these changes onto the original,{" "}
        <strong>
          <em>unnormalized</em>
        </strong>{" "}
        inputted token vectors as they came into the transformer block:{" "}
        {m`\mathbf{x}_t^{\text{mid}} = \mathbf{x}_t^{\text{in}} + \Delta\mathbf{x}_t`}
        , and that will be the new token vector that will then get passed on
        to the next stages.
      </p>
      <p>Of course, we do this all at once with one matrix addition operation:</p>
      {dm`X^{\text{mid}} = X^{\text{in}} + \Delta X`}

      <Block step="add1" />

      <p>
        We call it “mid” because we are now halfway through the transformer
        block.
      </p>
      <p>
        Now, all that remains is passing these token vectors into another
        operation, the MLP, updating them again, before finally passing on
        that final updated {m`X^{\text{out}}`} matrix to the next transformer
        block (and it will be <em>that</em> transformer block’s “input”, and
        the same cycle repeats all over again – but of course, with the
        trained parameters unique to that transformer block).
      </p>

      <h3>The Feedforward MLP Layer</h3>

      <p>
        With the {m`X^{\text{mid}}`} matrix in hand, we now proceed to the MLP
        half of the transformer block. But before putting it through, we need
        to first apply our second normalization operation – and it will once
        again be another LayerNorm, done exactly as we did before entering the
        multi-head attention block.
      </p>
      {dm`Y=\text{LayerNorm}(X^{\text{mid}})`}
      <p>
        I won’t rewrite the formulas here again – the process is the exact
        same as from above (once again we apply the operations on the matrix
        as a whole all at once).
      </p>
      <p>
        The only difference, though, is that we use a different pair of
        learned parameters for this LayerNorm:{" "}
        {m`\boldsymbol{\gamma}^{\text{mlp}}`} and{" "}
        {m`\boldsymbol{\beta}^{\text{mlp}}`}.
      </p>

      <Block step="norm2" />

      <p>
        Now the (heavily modified thus far) token vectors are ready to go
        through the MLP portion of the transformer block.
      </p>
      <p>
        For our transformer – and in a lot of common transformer
        architectures, too – this MLP has only one hidden layer.
      </p>
      <p>
        The number of hidden units (aka neurons) in the hidden layer is up to
        us to decide as part of the network architecture, but it is usually
        much greater than {m`d_{\text{model}}`}.
      </p>
      <p>
        The input to the MLP itself is each one of our token vectors – so the
        input layer is going to simply be a token vector, and that gets passed
        through the layers until the output layer.
      </p>
      <p>
        The output layer will bring the token vector back down to the normal
        embedding space {m`d_{\text{model}}`}.
      </p>
      <p>
        Just like in a normal MLP, each neuron in both the hidden and the
        output layers has dedicated weights for each neuron from the previous
        layer, as well as a bias that it applies (note: some transformer
        architectures actually choose to omit the biases entirely).
      </p>
      <p>
        Now, let {m`W^{\text{in}}`} be the matrix representing the weights of
        the neurons in the hidden layer (where each row of this matrix
        corresponds to the weights associated with one of the neurons in the
        hidden layer). {m`W^{\text{in}}`} is a{" "}
        {m`d_{\text{mlp}} \times d_{\text{model}}`} matrix.
      </p>
      <p>
        Each token vector inputted into the MLP undergoes the same operation
        when it enters the hidden layer:
      </p>
      {dm`\mathbf{u}_t = W^{\text{in}}\mathbf{y}_t + \mathbf{b}^{\text{in}}`}
      <p>
        It becomes a vector whose components are the preactivations of each of
        the neurons in the hidden layer.
      </p>
      <p>
        So in our implementation, keeping everything as a matrix per usual
        (applying the operations on all the incoming token vectors at once –
        so effectively the token vectors are entering all in parallel together
        as a matrix):
      </p>
      {dm`U = W^{\text{in}}Y + \mathbf{b}^{\text{in}}`}
      <p>
        Where this {m`\mathbf{b}^{\text{in}}`} gets added to{" "}
        <strong>each column</strong> of the {m`W^{\text{in}}Y`} matrix
        product.
      </p>
      <p>
        Then, these preactivations are run through the activation function of
        our MLP – which we choose to be ReLU (the ReLU here, denoted by{" "}
        {m`\phi`}, applies to each one of the elements of {m`U`}):
      </p>
      {dm`H = \phi(U)=\phi(W^{\text{in}}Y + \mathbf{b}^{\text{in}})`}
      <p>
        So now we have a matrix that represents what the activations (aka the
        outputs) of all the neurons in the hidden layer are, for each one of
        our inputted token embedding vectors. These activations, for each
        token vector input, make up each of the columns of {m`H`}.
      </p>
      <p>
        The final step is to once again run all these inputted vectors (which
        make up the columns in the {m`H`} matrix) into the output layer. Just
        like in normal MLPs, we do not usually have an activation function on
        the output layer.
      </p>
      {dm`M = W^{\text{out}}H + \mathbf{b}^{\text{out}}`}
      <p>
        Where once again, {m`W^{\text{out}}`} is the matrix of the weights of
        the output layer, and {m`\mathbf{b}^{\text{out}}`} are the biases of
        the output layer (if we chose to use biases in our model
        architecture). {m`W^{\text{out}}`} is a{" "}
        {m`d_{\text{model}} \times d_{\text{mlp}}`} matrix.
      </p>

      <MlpLayers />

      <p>
        Finally, all that there is left to do is update the token vectors that
        came into the MLP block (before being normalized) by adding {m`M`} to
        them, where each column of {m`M`} contains the “change” that the MLP
        block would like to add onto each one of the token vectors.
      </p>
      {dm`X^{\text{out}} = X^{\text{mid}} + M`}

      <Block step="add2" />

      <p>
        Now the whole process repeats{" "}
        <strong>
          all over again, for each transformer block in the model
        </strong>
        : {m`X^{\text{out}}`} will serve as the next transformer block’s input
        matrix. Inputs {m`X`} go through, starting from when they were the
        original vector embeddings, and they change further and further until
        they reach the end of the network… Let’s now see what happens when the
        FINAL transformer block finishes, and outputs the last{" "}
        {m`X^{\text{out}}`} matrix.
      </p>

      <h3>From the Last Block, to the Next Token</h3>

      <p>
        After coming out of the last transformer block, the{" "}
        {m`X^{\text{out}}`} matrix will undergo one last normalization
        operation (which, once again, has its own trained parameters to use).
      </p>
      <p>Let’s call this new matrix {m`F`}:</p>
      {dm`F=\text{LayerNorm}(X^{\text{out}})`}
      <p>
        Now this {m`F`} matrix contains, as its columns, the normalized
        version of each one of the input token vectors (which we denote with{" "}
        {m`\mathbf{f}_t`}), after they were heavily modified by all the
        transformer blocks they went through thus far.
      </p>
      <p>
        Our goal now is to extract, from these columns, information about the
        “next token” probability predictions that the model will make.
      </p>
      <p>
        Now here is the crucial step, known as “unembedding”: we will multiply
        this {m`F`} matrix by a trained matrix, {m`W^U`}, known as the
        unembedding matrix. This matrix is{" "}
        {m`n_{\text{vocab}} \times d_{\text{model}}`} – so it has one row for
        each of the tokens in the vocabulary list of the model.
      </p>
      <p>
        Therefore, for each one of the inputted token vectors (which have{" "}
        {m`d_{\text{model}}`} components), it outputs a new vector with{" "}
        {m`n_{\text{vocab}}`} components.
      </p>
      {dm`\boldsymbol{\ell}_t = W^U\mathbf{f}_t`}
      <p>Which, as a matrix multiplication, looks like:</p>
      {dm`L = W^U F`}
      <p>
        Each of these {m`\boldsymbol{\ell}_t`} vectors corresponds to a token
        from the originally inputted tokens. Its components are known as{" "}
        <strong>logits</strong>. Since there is one component for each token
        in the model’s vocabulary list, each logit corresponds to how strongly
        the model thinks that that token from the vocabulary list is going to
        be the <em>next</em> one after it.
      </p>
      <p>
        In order to make working with these logits easier, we prefer to
        softmax the {m`L`} matrix first (going down the columns) so that the
        columns sum up to 1, and accurately represent probabilities.
      </p>
      <p>
        The result is a probabilities matrix, {m`P=\text{softmax}(L)`}.
      </p>
      <p>
        Each column of {m`P`} contains (just like {m`L`} did) one entry per
        vocabulary token in the vocab list of the model, and each entry
        corresponds to the probability that the model believes that that token
        is going to be the next token after it.
      </p>

      <NextTokenPredictions />

      <blockquote>
        We could leave it as logits if we only ever took the top prediction,
        but converting to probabilities allows us to do random “sampling”.
      </blockquote>
      <p>
        For all the columns besides the last column, we can use their
        predictions as to what they think is the next token, as training
        examples. Why? Because we already have the actual sequence on hand. So
        each one of the tokens in a given input sequence will have a
        corresponding column in the {m`P`} matrix that says how likely it
        thinks each token is to come after it – so we can just look at the
        probability that it gave to the actual token that comes after it, and
        calculate a “loss”.
      </p>
      <p>
        This is possible thanks to the causal masking that we applied earlier,
        which made each token not receive contextual “information” from the
        tokens in front of it – so the resultant guesses that we have in each
        column of the {m`P`} matrix are legitimate guesses, not “cheating”.
      </p>
      <p>
        When we are actually running the model, what we care about is the last
        column – the one that contains the prediction for what the last token
        in the input sequence actually thinks is the token that comes after
        it.
      </p>
      <p>
        We can then take the token with the top probability, and then map its
        ID back to an entry in the model’s vocabulary list. The ID is simply
        going to be the index of that row (the component in the “probability
        vector” if we treat that column in {m`P`} as its own vector).
      </p>
      <blockquote>
        That’s because, as we defined from the start, each token in the
        vocabulary list has a matching ID (which is simply just its index in
        the list, so we can map to and from it quickly). So this is precisely
        just the exact reverse of the very original embedding step we did.
      </blockquote>
      <p>
        Alternatively, instead of always taking the top token, we can do
        random “sampling”: we pick the next token at random, using the
        probabilities in that last column as the odds (so a token with a
        probability of {m`0.51`} gets picked about 51% of the time). This
        makes the outputs more varied, and less repetitive.
      </p>
      <p>
        When we do this, we also usually add a “temperature” value, {m`T`}{" "}
        (not to be confused with the number of input tokens), which we divide
        each of the logits by, right before softmaxing them:
      </p>
      {dm`P_{wt} = \frac{e^{L_{wt}/T}}{\sum_{m=1}^{n_{\text{vocab}}}e^{L_{mt}/T}}`}
      <p>
        This is just the normal softmax formula, but with a way to control how
        “random” the sampling is. {m`T=1`} changes nothing, {m`T<1`} makes the
        most likely tokens even{" "}
        <strong>
          <em>more</em>
        </strong>{" "}
        likely, and {m`T>1`} evens out the odds between all the tokens. Of
        course, this only matters if we are sampling – dividing all the logits
        by the same positive number never changes their order, so the top
        token always stays the same.
      </p>

      <TemperatureScale />

      <p>
        We also usually don’t want to sample from the{" "}
        <strong>
          <em>entire</em>
        </strong>{" "}
        vocabulary list, because then the model could occasionally pick a
        really unlikely token that makes no sense. The two main approaches to
        prevent this are:
      </p>
      <ul>
        <li>
          <strong>Top-k:</strong> only keep the {m`k`} most likely tokens (for
          example, the top 40), and sample from those.
        </li>
        <li>
          <strong>Top-p:</strong> only keep the smallest group of top tokens
          whose probabilities add up to at least {m`p`} (for example,{" "}
          {m`0.9`}), and sample from those. So the number of tokens we keep
          changes, depending on how “confident” the model is.
        </li>
      </ul>
      <p>
        In both cases, the probabilities of the tokens that we kept get
        rescaled so that they sum up to 1 again, before we sample from them.
      </p>

      <TopKAndTopP />

      <p>
        Now with this additional token that we predicted, if we want to have
        the model keep generating more text, we will simply take this token
        and append it onto our original input text. Then, we will run this
        updated input text through the model all over again, and repeat this
        process. In our vocabulary list, we also usually dedicate one token to
        be an “end-of-sequence” token, which, when the model chooses it to be
        its next prediction, will tell us that it doesn’t want to continue
        outputting more text, so we stop inference. During training, we append
        this end-of-sequence token to our training examples to help the model
        learn when it should naturally “stop” its outputs.
      </p>

      <TokenByToken />

      <p>
        So that’s one full inference round, from the input text all the way to
        the next token. Everything that a transformer outputs is simply just
        this same process, repeated over and over again, one token at a time.
      </p>
    </PostShell>
  );
}
