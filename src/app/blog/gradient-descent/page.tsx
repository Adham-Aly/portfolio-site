import type { Metadata } from "next";
import Link from "next/link";
import { dm, m } from "@/components/math";
import { PostShell } from "@/components/post-shell";
import { getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/seo";
import { PerExampleCosts, SteppingDownhill, ThreeApproaches, WhenToStop } from "./_figures";

const post = getPost("gradient-descent")!;
export const metadata: Metadata = postMetadata(post);

export default function GradientDescentPost() {
  return (
    <PostShell post={post}>
      <p>
        In this article I aim to break down the gradient descent algorithm,
        which is the core part of Deep Learning that allows a neural network
        to learn.
      </p>
      <p>
        I am assuming that you know the background theory about neural
        networks and roughly how they work (it’s not too complicated, it’s
        just a bunch of repeated arithmetic through multiple layers). In fact,
        “running” the network (called the “forward pass”) is trivially easy.
        The problem is getting it to actually produce the right outputs.
      </p>
      <p>
        Gradient descent accomplishes this by using what we call a “cost” or
        “loss”, which gets assigned to each output of the neural network (for
        whatever example you might give it) – it’s a number telling you how
        wrong the network was.
      </p>
      <p>
        We can treat this number as the output of what we will call the cost
        function: a function of the parameters (weights + biases) of the
        network. So our goal becomes finding a good approximation for the
        “global minimum” of this cost function.
      </p>
      <p>
        To do this, we need a way to figure out which inputs (configurations
        of the parameters) to the cost function produce a low cost. That’s
        what gradient descent does – and not just for a single training
        example, but for the whole training dataset, so that the model can
        hopefully produce correct predictions even on things it’s never seen
        before.
      </p>
      <p>
        The function that we are trying to minimize, in order to make the
        neural network “learn”, is the average cost function over the entire
        training set.
      </p>
      <p>
        Running each example from the training set individually (for a certain
        configuration of the parameters of the network) will result in a
        different “loss” value for each example – how wrong the neural
        network’s prediction was for that individual example.
      </p>
      <p>
        So each training example that we could provide to the neural network
        has its own “per-example” cost function (which has its own
        “landscape”). The parameters are the actual input variables to the
        function, and it outputs “how wrong” the model is in its prediction
        for that specific training example.
      </p>
      <p>
        As you change the parameters in the network, the output of a specific
        per-example cost function changes – because “how wrong” the model’s
        prediction is changes as we change the input into the cost function.
      </p>
      <p>
        We can think of all the weights and biases as forming one long vector{" "}
        {m`\theta`}. Each training example {m`(x_i, y_i)`} defines its own
        loss function over parameter space:
      </p>
      {dm`L_i(\theta) = \ell\big(f(x_i;\theta),\, y_i\big)`}
      <p>
        Where {m`x_i`} is the “input” of the training example, {m`y_i`} is the
        expected output (aka the “label” of that training example),{" "}
        {m`f(x_i;\theta)`} is the network’s prediction, and {m`\ell`} measures
        how wrong that prediction is. The input and its label are fixed
        constants inside {m`L_i`}, so together they set its shape.
      </p>
      <p>
        The average cost function is simply defined as the average of all the
        per-example cost functions, over all {m`N`} examples in the training
        data:
      </p>
      {dm`C(\theta) = \frac{1}{N}\sum_{i=1}^{N} L_i(\theta)`}
      <p>
        Our goal is to find a setting of the parameters {m`\theta`} (a point
        in parameter space) that makes the average cost function as small as
        possible. Ideally that would be its global minimum, but for a neural
        network, gradient descent can’t guarantee finding it. In practice it
        finds a good low point, and that works well.
      </p>
      <p>
        A low average cost means the model’s error on a typical training
        example is small. It doesn’t mean every example’s error is small. The
        minimum is a compromise between examples that pull the weights in
        different directions, so some examples can still be wrong. Rare kinds
        of examples also barely affect the average, so the model can stay bad
        on them.
      </p>

      <PerExampleCosts />

      <h2>How It Works</h2>

      <p>
        The way we actually minimize the average cost function is through
        gradient descent. We continuously step in the direction of steepest
        decrease until we reach a good minimum for the average cost function.
      </p>
      <p>
        First, you begin by setting the parameters in the network to be some
        random numbers.
      </p>
      <p>
        Then what you do is you figure out how wrong the network is, on
        average, right now. So with the current parameters that it has, what
        is the output of the average cost function?
      </p>
      <p>
        What we then do is compute what is known as the gradient in
        multivariable calculus: a vector that points in the direction of
        fastest increase of the function (the direction where it is the
        steepest). This is written as {m`\nabla C`}. Its entries are (as you
        remember from Calculus 3) the partial derivatives of {m`C`} with
        respect to each of its variables (in this case the different
        parameters):
      </p>
      {dm`\nabla C(\theta) = \begin{bmatrix} \dfrac{\partial C}{\partial \theta_1} \rule{0pt}{1.75em} \\[1.1em] \dfrac{\partial C}{\partial \theta_2} \\[0.9em] \vdots \\[0.5em] \dfrac{\partial C}{\partial \theta_n} \rule[-1.3em]{0pt}{1.3em} \end{bmatrix}`}
      <p>
        Where {m`\theta = (\theta_1, \theta_2, \dots, \theta_n)`} lists every
        weight and bias in the network, so {m`n`} is the total number of
        parameters.
      </p>
      <p>
        What we then do is update all the parameters of the function by
        “stepping” them in the opposite direction of the gradient – because
        the opposite direction of the gradient is the direction of steepest{" "}
        <strong>
          <em>descent</em>
        </strong>{" "}
        (the direction in which the function decreases the fastest).
      </p>
      <p>
        We do this by subtracting from each parameter some scalar multiple of
        its corresponding entry in the {m`\nabla C(\theta)`} vector. This
        scalar, usually written as {m`\eta`}, is known as the “learning rate”:
      </p>
      {dm`\theta_j \leftarrow \theta_j - \eta \, \frac{\partial C}{\partial \theta_j} \quad \text{for each } j = 1, \dots, n`}
      <p>
        After we do this updating process, we will end up with new parameters –
        so now our average cost function has a different set of inputs, and we
        are at a different “point” in space. Visualize it as though you took a
        step downhill on a curved surface (like a bunch of hills next to each
        other).
      </p>
      <p>
        With the new parameters, we will calculate the gradient again – this
        time it will be the gradient of the average cost function at that new
        point. And we repeat the updating process of the parameters again.
      </p>
      <p>
        Each time we make an update, we will notice that the output of the
        average cost function is smaller and smaller (as long as the learning
        rate is small enough) – because we are shifting the parameters of the
        neural network in the direction that makes the average cost function
        decrease.
      </p>
      <p>
        We keep repeating this process until the average cost function stops
        decreasing, or until we are satisfied with the results.
      </p>

      <SteppingDownhill />

      <h2>The Three Approaches</h2>

      <p>
        There are three different approaches to gradient descent, and they
        differ in the way that we decide in which direction we step, and how
        frequently.
      </p>
      <blockquote>
        <strong>An epoch</strong> is one pass over all the training examples,
        where we calculate each of their per-example cost function gradients.
        This definition is the same regardless of which of the three gradient
        descent approaches we choose.
      </blockquote>
      <p>
        The key calculus fact that we must keep in mind is that{" "}
        <strong>
          <em>the gradient of the average is the average of the gradients</em>
        </strong>
        :
      </p>
      {dm`\nabla C(\theta) = \frac{1}{N}\sum_{i=1}^{N} \nabla L_i(\theta)`}
      <p>
        So to get the true gradient of the average cost function at a certain
        point, compute each example’s gradient at the current {m`\theta`} and
        average them. The way we compute each of those per-example gradients
        is through{" "}
        <Link href="/blog/backpropagation" className="link">
          Backpropagation
        </Link>{" "}
        (in that post, {m`C`} is the per-example cost function, which we call{" "}
        {m`L_i`} here).
      </p>

      <h3>Full-Batch Gradient Descent</h3>
      <p>
        This is the “classic” approach: stepping in the (opposite) direction
        of the{" "}
        <strong>
          <em>actual</em>
        </strong>{" "}
        gradient of the average cost function. This gives the true optimal
        direction (so steepest decrease) of the step to take, based on all the
        per-example cost functions at the current configuration of parameters.
      </p>
      <p>
        We loop over each of the individual training examples, and for each
        one, we calculate the gradient of its per-example cost function. After
        looping over all of them, we average the per-example gradients to
        obtain the <em>true</em> gradient, and then update all the parameters
        by stepping in the opposite direction of it.
      </p>
      <p>
        So the step happens once per epoch, at the end – all the individual
        per-example gradients were computed with the same parameters; we don’t
        update them along the way or anything.
      </p>

      <h3>Mini-Batch Gradient Descent</h3>
      <p>
        You begin by randomly shuffling the training data and splitting it
        into {m`M`} batches. Then, for each of the {m`M`} batches, you
        calculate the{" "}
        <strong>gradient of the average cost function over ONLY that batch</strong>{" "}
        (not over the training data as a whole). This gradient is written as{" "}
        {m`\nabla C_{\mathcal{B}}(\theta)`}. You then step the parameters in
        the opposite direction of it.
      </p>
      <p>
        Afterwards you move on to the next batch and repeat the same process
        on it, until you go through all the batches, which marks the end of
        one epoch. At the start of each epoch, the training examples are
        reshuffled into different batches.
      </p>
      <p>
        This computes a more approximate direction of the best step to take
        (so every now and then, a step can actually make the average cost
        slightly bigger), but we step more frequently – there are {m`M`} steps
        per epoch, as opposed to only one.
      </p>

      <h3>Stochastic Gradient Descent</h3>
      <p>
        This is the most straightforward approach: you don’t compute any
        average gradients at all, ever.
      </p>
      <p>
        All that this approach does is loop over every single example in the
        training set (in a random order), and then for each example, calculate
        the gradient of its per-example cost function, and then immediately
        update the parameters by stepping in the (opposite) direction of that
        gradient.
      </p>
      <p>
        This means that in each epoch, we do {m`N`} steps (as in parameter
        updates) – one for each example in the training dataset.
      </p>

      <ThreeApproaches />

      <h2>Training Completion</h2>

      <p>
        We do as many epochs as necessary: gradient descent ends once the
        training completion condition is met, which is usually when the
        “validation loss” stops decreasing.
      </p>
      <p>
        A low training cost doesn’t by itself mean the model will be right on
        inputs it has never seen, because it can memorize the training
        examples instead of learning general patterns. This is called{" "}
        <strong>
          <em>overfitting</em>
        </strong>
        . The real goal is low error on new data, and minimizing {m`C`} is how
        we work toward it.
      </p>
      <p>
        So we hold out validation and test data that’s never used for
        training, and measure the model’s performance on it. At the end of
        each epoch, we do a few forward passes (so normal runs, without
        backpropagation or gradient descent) on the validation data. The
        average loss over that dataset is known as the “validation loss”.
      </p>
      <p>
        At some point, the validation loss will usually stop decreasing, and
        actually begin increasing again – this is where the model ends up
        memorizing the answers to the data it was trained on. So we want to
        end the training loop right before overfitting begins.
      </p>

      <WhenToStop />

      <p>
        If the model does well on held-out data, and new inputs look like the
        training data, it will probably do well on them too: right on average,
        with occasional mistakes.
      </p>
    </PostShell>
  );
}
