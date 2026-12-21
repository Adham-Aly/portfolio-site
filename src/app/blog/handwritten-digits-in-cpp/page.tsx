import type { Metadata } from "next";
import Link from "next/link";
import { Code, Terminal } from "@/components/code";
import { Tex, dm, m } from "@/components/math";
import { PostShell } from "@/components/post-shell";
import { getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/seo";
import { showOutput, trainOutput } from "./_code/output";
import * as source from "./_code/source";
import { BackwardPassMap, EarlyStopping, MiniBatchStep, RowsAndColumns } from "./_figures";

const post = getPost("handwritten-digits-in-cpp")!;
export const metadata: Metadata = postMetadata(post);

const REPO = "https://github.com/Adham-Aly/num-recog-cpp";

export default function HandwrittenDigitsPost() {
  return (
    <PostShell post={post}>
      <p>
        This is the “real world” application of my two blog posts on{" "}
        <Link href="/blog/backpropagation" className="link">
          Backpropagation
        </Link>{" "}
        and{" "}
        <Link href="/blog/gradient-descent" className="link">
          Gradient Descent
        </Link>
        . In those posts, everything was done on paper – the formulas, the
        indices, the computational graphs. In this one, I go through how I
        actually implemented all of it in code, by writing a neural network in
        C++ that learns to recognize handwritten digits.
      </p>
      <p>
        It is written completely from scratch: there are no libraries involved
        at all (no PyTorch, no autodiff engine, not even a linear algebra
        library), it’s just vectors of doubles and a lot of for loops. So all
        of the work that an autodiff engine would normally do for you “under
        the hood” is done by hand here, using exactly the formulas from the
        Backpropagation post.
      </p>
      <p>
        The full code is on{" "}
        <a href={REPO} className="link">
          GitHub
        </a>
        . Most of it is honestly just boilerplate (reading the dataset files,
        handling the command line, etc.), so I’ll go through those parts pretty
        quickly. The parts I’ll spend the most time on are the two functions
        that actually make the network learn: <code>backwardPass</code>, which does
        the backpropagation, and <code>gradientDescent</code>, which does the
        gradient descent.
      </p>
      <p>
        I am assuming that you’ve read those two posts (or that you already
        know how backpropagation and gradient descent work), because I’ll be
        referring back to them a lot – the code is pretty much a direct
        translation of the formulas that we derived there.
      </p>

      <h2>The Data</h2>

      <p>
        The dataset is MNIST: 70,000 images of handwritten digits from 0 to 9,
        each one 28×28 pixels in grayscale, and labelled with the digit that it
        is. 60,000 of them are meant for training, and the other 10,000 are
        for testing.
      </p>
      <p>
        The files come in a very simple binary format called IDX: a short
        header, followed by the raw data (one byte for each pixel in the image
        files, and one byte for each label in the label files). The header
        starts with a “magic number” that says what kind of file it is (2051
        for images and 2049 for labels), then the number of items in the file,
        and then, for images only, the number of rows and columns.
      </p>
      <p>
        All of the loading code is in <code>mnist.hpp</code>:
      </p>
      <Code code={source.loadMnist} />
      <p>
        The numbers in the header are 4 bytes each and stored “big-endian”
        (most significant byte first), so <code>read_u32_be</code> reads them
        one byte at a time and puts them back together in the right order. Each
        pixel gets divided by 255, so that it ends up between 0 (empty
        background) and 1 (fully inked). These pixel values are going to be
        the activations of the input layer – so the input layer has 28 × 28 =
        784 neurons.
      </p>
      <p>
        To check that the loading actually works, I wrote a small command that
        prints out any image from the training set as text:
      </p>
      <Terminal command="./mnist show --index 0" output={showOutput} />
      <p>
        <code>print_digit</code> (also in <code>mnist.hpp</code>) maps each
        pixel to one of 10 characters, from a space for 0 up to an @ for 1, and
        prints each one twice so that the digit doesn’t come out squashed
        (characters are about twice as tall as they are wide):
      </p>
      <Code code={source.printDigit} />
      <p>
        The <code>show</code> command itself, and the (very basic) handling of
        the command line arguments, are in <code>cli_helpers.hpp</code>:
      </p>
      <Code code={source.cliHelpers} />
      <p>
        And <code>main</code> just checks whether the first argument is{" "}
        <code>show</code> or <code>train</code>:
      </p>
      <Code code={source.main} />

      <h2>The Network</h2>

      <p>
        The network is the exact same one from the “Example for a Basic
        Feedforward MLP” section of the Backpropagation post: a standard densely
        connected feedforward network, with sigmoid activations and quadratic
        loss. It has three layers: 784 input neurons (one for each pixel), 30
        neurons in the hidden layer, and 10 output neurons (one for each digit).
      </p>
      <p>
        Here is how it’s represented, at the top of <code>main.cpp</code>:
      </p>
      <Code code={source.network} />
      <p>
        A <code>vec</code> is a list of doubles, and a <code>matrix</code> is a
        list of <code>vec</code>s. For each layer {m`l`},{" "}
        <code>weightsMatrices[l]</code> is a matrix with one row for each neuron
        in layer {m`l`}, and one column for each neuron in layer {m`l-1`}. So{" "}
        <code>weightsMatrices[l][j][k]</code> is exactly the {m`w^l_{jk}`} from
        the Backpropagation post: the weight on the connection going into
        neuron {m`j`} in layer {m`l`}, from neuron {m`k`} in layer {m`l-1`}. In
        the same way, <code>b[l][j]</code> is {m`b^l_j`}.
      </p>
      <p>
        Layer 0 is the input layer, and since nothing feeds into it, it doesn’t
        have any weights or biases – so <code>weightsMatrices[0]</code> and{" "}
        <code>b[0]</code> are just left empty. That way, the layer numbers in
        the code are the same as the {m`l`}’s in the formulas.
      </p>
      <p>The other structs:</p>
      <ul>
        <li>
          <code>SavedValues</code> holds the {m`z`}’s and {m`a`}’s of every
          neuron. These are the “intermediate values” from the Backpropagation
          post (the values of the non-leaf nodes in the computational graph),
          which we store during the forward pass because the local derivatives
          need them during the backward pass.
        </li>
        <li>
          <code>Gradient</code> holds an adjoint for every weight and every bias
          in the network ({m`\bar{w}^l_{jk}`} and {m`\bar{b}^l_j`}), so it has
          the exact same shape as the network’s weights and biases. Together,
          these adjoints are all of the components of the gradient vector of
          the per-example cost function – hence the name.
        </li>
        <li>
          <code>EvalResult</code> is for measuring how well the network is
          doing (more on that later).
        </li>
      </ul>
      <p>
        Finally, <code>sigmoid</code> is {m`\sigma`}, and{" "}
        <code>sigmoidPrime</code> is its derivative,{" "}
        {m`\sigma'(z) = \sigma(z)\big(1 - \sigma(z)\big)`}, which is the local
        derivative of {m`a^l_j`} with respect to {m`z^l_j`}.
      </p>

      <h2>The Forward Pass</h2>

      <p>
        Before we can do backpropagation on a training example, we first have
        to do a forward pass on it: plug in the inputs, and compute everything
        all the way up to the output, saving the intermediate values along the
        way. For our network, that is node formulas (1) and (2) from the
        Backpropagation post:
      </p>
      <Tex
        display
        tex={String.raw`z^l_j = \sum_k w^l_{jk}\,a^{l-1}_k + b^l_j \qquad\qquad a^l_j = \sigma(z^l_j)`}
        narrow={String.raw`\begin{aligned}
z^l_j &= \sum_k w^l_{jk}\,a^{l-1}_k + b^l_j \\[0.5em]
a^l_j &= \sigma(z^l_j)
\end{aligned}`}
      />
      <p>And here is the code:</p>
      <Code code={source.forwardPass} />
      <p>
        For each layer (starting from layer 1, since the input layer’s
        activations are just the pixels), it goes over each of the neurons in
        the layer, adds up its weighted inputs, adds on its bias, and then saves
        both {m`z`} and {m`a = \sigma(z)`}.
      </p>
      <blockquote>
        Note that in this function, I used <code>i</code> for the neuron in the
        current layer and <code>j</code> for the neuron in the previous layer –
        so the code’s <code>i</code> and <code>j</code> are the formula’s{" "}
        {m`j`} and {m`k`}.
      </blockquote>
      <p>
        One thing to notice is that the forward pass never actually computes
        the cost, {m`C`}. It doesn’t have to, because the backward pass never
        needs the value of {m`C`} itself – only its derivative with respect to
        the output activations, which is just {m`a^L_j - y_j`}.
      </p>

      <h2>The Backward Pass</h2>

      <p>
        This is the main part. Here are the five adjoint formulas that we
        derived at the end of the Backpropagation post, for the exact network
        that we are using:
      </p>
      {dm`\begin{aligned}
&(1)\quad \bar{a}^L_j = a^L_j - y_j \\
&(2)\quad \bar{z}^l_j = \bar{a}^l_j\,\sigma'(z^l_j) \\
&(3)\quad \bar{a}^l_j = \sum_k (\bar{z}^{l+1}_k \,w^{l+1}_{kj}) \qquad (l < L) \\
&(4)\quad \bar{b}^l_j = \bar{z}^l_j \\
&(5)\quad \bar{w}^l_{jk} = \bar{z}^l_j\,a^{l-1}_k
\end{aligned}`}
      <p>
        In the code, all that we have to do is evaluate these formulas, with
        the numbers that were saved from the forward pass. The only thing we
        need to be careful about is the <em>order</em> that we compute them
        in, since each adjoint is computed from the adjoints of the nodes that
        it feeds (that is the whole point of the recursive formula):
      </p>
      <ul>
        <li>(1) only needs values from the forward pass, so it can be computed right away.</li>
        <li>
          (2) needs {m`\bar{a}^l_j`}, from the same layer.
        </li>
        <li>
          (3) needs {m`\bar{z}^{l+1}_k`}, from the layer after it.
        </li>
        <li>
          (4) and (5) need {m`\bar{z}^l_j`}, from the same layer.
        </li>
      </ul>
      <p>
        So we go through the layers backwards, from the output layer down to
        the first hidden layer, and in each layer we first compute the{" "}
        {m`\bar{a}`}’s, then the {m`\bar{z}`}’s, and then the {m`\bar{b}`}’s and{" "}
        {m`\bar{w}`}’s. (This is where the “backward” in backward pass comes
        from.)
      </p>
      <p>Here is the start of the function:</p>
      <Code code={source.backwardStart} />
      <p>
        <code>y</code> is the label of the training example, as a vector (we’ll
        see how it gets built later on). The main loop goes over the layers,
        starting from the output layer and going backwards. In this function
        the layer is called <code>i</code> instead of {m`l`}, but{" "}
        <code>j</code> and <code>k</code> mean the exact same thing as they do
        in the formulas: <code>j</code> is a neuron in the current layer, and{" "}
        <code>k</code> is a neuron in the layer before or after it.
      </p>
      <p>
        <code>zBar</code> holds the {m`\bar{z}`}’s of every layer, while{" "}
        <code>aBar</code> gets created fresh for each layer. That’s because of
        formula (3): the {m`\bar{a}`}’s of a layer are only ever used to
        compute the {m`\bar{z}`}’s of that same layer, but the {m`\bar{z}`}’s
        of a layer are needed again in the <em>next</em> iteration of the loop,
        to compute the {m`\bar{a}`}’s of the layer before it.
      </p>
      <p>
        Then come the {m`\bar{a}`}’s. For the output layer, it’s formula (1):
      </p>
      {dm`\bar{a}^L_j = a^L_j - y_j`}
      <Code code={source.backwardOutput} />
      <p>
        The output activation (saved from the forward pass), minus the label.
        That’s it.
      </p>
      <p>For a hidden layer, it’s formula (3):</p>
      {dm`\bar{a}^l_j = \sum_k (\bar{z}^{l+1}_k\, w^{l+1}_{kj})`}
      <Code code={source.backwardHidden} />
      <p>
        A hidden activation feeds every single neuron in the next layer, so its
        adjoint has one term for each of them – that’s the inner loop over{" "}
        <code>k</code>. And <code>zBar[i + 1]</code> is already filled in, from
        the previous iteration of the main loop.
      </p>
      <p>
        Pay attention to the order of the indices in{" "}
        <code>weightsMatrices[i + 1][k][j]</code>. In the forward pass, each
        neuron used the weights coming <em>into</em> it, which is its row of the
        weight matrix (<code>currLayerWeights[i][j]</code>, where <code>j</code>{" "}
        changes). Here it’s the other way around: {m`\bar{a}^l_j`} uses the
        weights going <em>out of</em> neuron {m`j`}, which is a column of the
        next layer’s weight matrix (<code>k</code> changes, and <code>j</code>{" "}
        stays the same).
      </p>

      <RowsAndColumns />

      <blockquote>
        In linear algebra terms, the forward pass multiplies the activations by
        the weight matrix, and this part of the backward pass multiplies the{" "}
        {m`\bar{z}`}’s by its transpose – which is why you’ll often see
        backpropagation written with a {m`W^T`} in it.
      </blockquote>
      <p>
        Once the layer’s {m`\bar{a}`}’s are known (whichever of the two ways
        they were computed), the rest is the same for every layer:
      </p>
      <Code code={source.backwardRest} />
      <ul>
        <li>
          <code>zBar[i][j]</code> is formula (2),{" "}
          {m`\bar{z}^l_j = \bar{a}^l_j\,\sigma'(z^l_j)`}, using the {m`z`} that
          was saved from the forward pass.
        </li>
        <li>
          <code>bAdjoint[i][j]</code> is formula (4), {m`\bar{b}^l_j = \bar{z}^l_j`}{" "}
          – the bias adjoint is literally just a copy of the z adjoint.
        </li>
        <li>
          <code>wAdjoint[i][j][k]</code> is formula (5),{" "}
          {m`\bar{w}^l_{jk} = \bar{z}^l_j\,a^{l-1}_k`}, using the previous
          layer’s activations from the forward pass. A neuron has one weight
          for every neuron in the layer before it, hence the loop over{" "}
          <code>k</code>.
        </li>
      </ul>
      <p>
        So each of the five formulas ended up as exactly one line of code
        (formula (3) is one line inside of a loop, because of the sum). Here is
        the whole function at once, without the comments:
      </p>

      <BackwardPassMap />

      <blockquote>
        Note that the main loop stops at <code>i &gt; 0</code>, so it never
        computes the {m`\bar{a}`}’s of the input layer. Those would be the
        adjoints of the pixels, which (as I explained in the “More information”
        part of the Backpropagation post) are extra information that the
        gradient vector has no use for. The same goes for the adjoints of the
        label, {m`y`}.
      </blockquote>
      <blockquote>
        Since {m`\sigma(z^l_j)`} is just {m`a^l_j`},{" "}
        <code>sigmoidPrime(saved.z[i][j])</code> is recomputing something that
        we already have: it could have been{" "}
        <code>saved.a[i][j] * (1 - saved.a[i][j])</code>, and then the forward
        pass wouldn’t even need to save the {m`z`}’s.
      </blockquote>
      <p>
        And that’s backpropagation. After this function runs,{" "}
        <code>gradients</code> holds the gradient vector of the per-example cost
        function for that one training example, at the current point in
        parameter space – which is exactly what gradient descent needs.
      </p>

      <h2>Gradient Descent</h2>

      <p>
        Now that we can compute the gradient of any per-example cost function,
        we can actually put it to use. The approach that I went with is
        mini-batch gradient descent: at the start of every epoch, shuffle the
        training examples and split them into batches, and then for each
        batch, compute the gradient of the average cost function over only that
        batch, and step the parameters in the opposite direction of it.
      </p>
      <p>
        Since the gradient of the average is the average of the gradients, the
        gradient over a batch {m`\mathcal{B}`} is just the average of the
        per-example gradients in it – each of which we get from one forward
        pass and one backward pass:
      </p>
      {dm`\nabla C_{\mathcal{B}}(\theta) = \frac{1}{|\mathcal{B}|}\sum_{i \in \mathcal{B}} \nabla L_i(\theta)`}
      <p>
        Where {m`|\mathcal{B}|`} is the batch size. Just like in the Gradient
        Descent post, {m`L_i`} is the per-example cost function, which is what
        the Backpropagation post (and <code>backwardPass</code>) calls {m`C`}.
      </p>
      <p>
        Before writing any of the training code, I wrote out the whole training
        loop in pseudocode, in a file in the repo called{" "}
        <code>learning-algorithm.md</code>:
      </p>
      <Code code={source.plan} lang="text" />
      <p>
        The real code ended up following it pretty closely (minus the classes,
        which I didn’t end up using), so let’s go through it in the same order.
      </p>

      <h3>Random Parameters</h3>
      <p>
        First, we begin by setting the parameters in the network to be some
        random numbers. That’s <code>init_network</code>:
      </p>
      <Code code={source.initNetwork} />
      <p>
        Each weight is drawn from a normal distribution with a mean of 0 and a
        standard deviation of {m`1/\sqrt{n}`}, where {m`n`} is the number of
        neurons in the previous layer, and each bias is drawn from a standard
        normal distribution.
      </p>
      <p>
        The reason for shrinking the weights as {m`n`} grows is in the comment.{" "}
        {m`z^l_j`} is a sum of {m`n`} terms, so if the weights were too big, the{" "}
        {m`z`}’s would be huge, and the sigmoid would be stuck at either 0 or 1
        – where its slope, {m`\sigma'`}, is basically 0. And since every weight
        and bias adjoint is a z adjoint times something (formulas (4) and (5)),
        and every z adjoint has a {m`\sigma'`} in it (formula (2)), the whole
        gradient would be basically 0 too, so the network would barely learn
        anything.
      </p>

      <h3>Splitting the Data</h3>
      <p>
        The 60,000 training images get split in two: the first 50,000 are the
        training set, and the last 10,000 are held out as the validation set,
        which never gets trained on (we’ll use it to decide when to stop). The
        10,000 test images aren’t used anywhere in this code.{" "}
        <code>dataset_splitting</code> just copies a range of examples into a
        new dataset:
      </p>
      <Code code={source.datasetSplitting} />

      <h3>Setting Up</h3>
      <p>
        Here is the beginning of <code>gradientDescent</code>:
      </p>
      <Code code={source.descentSetup} />
      <p>
        <code>order</code> is a list of the indices of the training examples,
        from 0 to 49,999. Instead of shuffling the training set itself, we
        shuffle this list, and then go through the examples in that order – so
        no images actually get moved around in memory.
      </p>
      <p>
        <code>batch_gradient</code> is for the gradient over the current batch,
        so it gets the exact same shape as the weights and biases (one entry
        for every parameter). <code>perExample_gradient</code> is where{" "}
        <code>backwardPass</code> writes each example’s gradient – it never
        needs to be reset, since <code>backwardPass</code> overwrites every
        single entry of it. And <code>zero_gradient</code> is a copy that stays
        all 0s, for resetting <code>batch_gradient</code> at the start of every
        batch. (The early stopping variables at the top are for the end of each
        epoch, which we’ll get to in the next section.)
      </p>

      <h3>The Training Loop</h3>
      <p>And here is the loop itself, which is the heart of the whole program:</p>
      <Code code={source.descentLoop} />
      <p>
        At the start of every epoch, <code>order</code> gets shuffled, and then
        we go through the batches one by one. For each batch, we clear out{" "}
        <code>batch_gradient</code>, and then for each example in it, we build
        its label vector <code>y</code>, run the forward pass on its image, run
        the backward pass (which writes its gradient into{" "}
        <code>perExample_gradient</code>), and then add that gradient onto{" "}
        <code>batch_gradient</code>.
      </p>
      <p>
        <code>build_y</code> turns the label (a digit from 0 to 9) into a
        “one-hot” vector: 10 numbers that are all 0, except for a 1 at the index
        of the correct digit. This is what we want the output layer to output –
        so for an image of a 5, we want the output neuron for 5 to be 1, and
        every other one to be 0:
      </p>
      <Code code={source.buildY} />
      <p>
        And <code>update_gradient</code> just adds the example’s gradient onto
        the batch’s running total, entry by entry:
      </p>
      <Code code={source.updateGradient} />
      <p>
        So after going through all the examples in the batch,{" "}
        <code>batch_gradient</code> holds the{" "}
        <strong>
          <em>sum</em>
        </strong>{" "}
        of their gradients, not the average. The average only comes in with the
        step:
      </p>
      <Tex
        display
        tex={String.raw`\theta_j \leftarrow \theta_j - \eta\,\frac{\partial C_{\mathcal{B}}}{\partial \theta_j} = \theta_j - \frac{\eta}{|\mathcal{B}|}\sum_{i \in \mathcal{B}} \frac{\partial L_i}{\partial \theta_j}`}
        narrow={String.raw`\begin{aligned}
\theta_j &\leftarrow \theta_j - \eta\,\frac{\partial C_{\mathcal{B}}}{\partial \theta_j} \\[0.5em]
&= \theta_j - \frac{\eta}{|\mathcal{B}|}\sum_{i \in \mathcal{B}} \frac{\partial L_i}{\partial \theta_j}
\end{aligned}`}
      />
      <p>
        Instead of dividing every entry of <code>batch_gradient</code> by the
        batch size and then multiplying it by the learning rate, the code folds
        the two together into one number,{" "}
        <code>stepSize = learningRate / batch_size</code>, and subtracts{" "}
        <code>stepSize</code> times the sum from every weight and bias. It’s the
        same thing, just with one multiplication per parameter instead of two.
      </p>

      <MiniBatchStep />

      <p>
        With a batch size of 1000, the 50,000 training examples make 50
        batches, so there are 50 steps per epoch. The nice thing about writing
        it this way is that the batch size is the <em>only</em> thing that
        decides which of the three approaches from the Gradient Descent post
        this is: with a batch size of 50,000 (the whole training set) it would
        be full-batch gradient descent, with one step per epoch, and with a
        batch size of 1 it would be stochastic gradient descent, with 50,000
        steps per epoch. Nothing else in the code would have to change.
      </p>

      <h2>Training Completion</h2>

      <p>
        At the end of every epoch, we check how the network is doing on the
        validation set. Like I said in the Gradient Descent post, this is just
        a forward pass on each of the validation examples – no backpropagation
        and no gradient descent. That’s what <code>evaluate</code> does:
      </p>
      <Code code={source.evaluate} />
      <p>
        For each validation image, it runs the forward pass, and then does two
        things: it finds which output neuron has the highest activation (that’s
        the network’s prediction – the digit that it thinks the image is), and
        it adds on the image’s cost, which is the same quadratic loss as always,{" "}
        {m`C = \tfrac12\sum_j (a^L_j - y_j)^2`}. At the end, it returns the
        average cost over the whole validation set (the “validation loss”), and
        the fraction of the images that it got right (the “accuracy”).
      </p>
      <p>
        Back in <code>gradientDescent</code>, this is the rest of the loop:
      </p>
      <Code code={source.descentStop} />
      <p>
        This is the training completion condition from the Gradient Descent
        post (stop once the validation loss stops decreasing), but with one
        small change. The validation loss doesn’t go down perfectly smoothly –
        it bounces around a little from epoch to epoch – so if we stopped the
        very first time that it went up, we could stop way too early. So
        instead, the code keeps track of the best validation loss so far, and
        only stops once it has gone 5 epochs in a row (the “patience”) without
        beating it. And then, since those last few epochs didn’t make the
        network any better, it goes back to the copy of the network from the
        best epoch.
      </p>

      <EarlyStopping />

      <h2>Running It</h2>

      <p>
        Last of all, <code>cmd_train</code> (which is what{" "}
        <code>./mnist train</code> runs) puts everything together:
      </p>
      <Code code={source.cmdTrain} />
      <p>
        It loads the training data, creates a network with 784, 30 and 10
        neurons in its three layers, fills it with random weights and biases,
        and then trains it with a batch size of 1000 and a learning rate of
        3.0. The random number generator gets a fixed seed (42), so every run
        gives exactly the same results.
      </p>
      <p>Here’s what it prints:</p>
      <Terminal command="./mnist train" output={trainOutput} />
      <p>
        It stops after epoch 238: the lowest validation loss was at epoch 233,
        and none of the five epochs after it beat it. So the network that it
        ends up with is the one from epoch 233, which gets 96.03% of the
        validation images right – even though it has never trained on any of
        them.
      </p>
    </PostShell>
  );
}
