import type { Metadata } from "next";
import Link from "next/link";
import { Tex, dm, m } from "@/components/math";
import { PostShell } from "@/components/post-shell";
import { getPost } from "@/lib/posts";
import { postMetadata } from "@/lib/seo";
import {
  AdjointGraph,
  ChainRuleTree,
  LocalDerivativeGraph,
  NetworkAdjoints,
  NetworkLocalDerivatives,
} from "./_figures";
import { BackwardStep } from "./_figures/backward-step";

const post = getPost("backpropagation")!;
export const metadata: Metadata = postMetadata(post);

export default function BackpropagationPost() {
  return (
    <PostShell post={post}>
      <p>
        This is the continuation/supplement guide to my blog post on{" "}
        <Link href="/blog/gradient-descent" className="link">
          Gradient Descent
        </Link>
        .
      </p>
      <p>
        Backpropagation is the process through which we obtain the components
        of the gradient vector for a specific per-example cost function, at
        the point in the parameter space that we are in.
      </p>
      <p>
        The point in the parameter space that we are in depends on the current
        configuration of all the parameters of the neural network (all of the
        weights and biases).
      </p>
      <p>
        Changing the current “example” (so altering either the expected
        output/label or the inputs) simply gives you a different per-example
        cost function (and if we didn’t change the parameters, then we’d still
        be at the same point in the million-dimensional parameter space, just
        for a different “landscape”). The purpose of backpropagation is that
        we run it on each one of the different per-example cost functions.
      </p>
      <p>
        This algorithm involves computing the partial derivatives of a
        multivariable function, the per-example cost function {m`C`}, with
        respect to every parameter in the network – that is what makes up the
        gradient vector.
      </p>
      <p>
        The normal approach that you would do in Calculus when computing
        partial derivatives involving the chain rule by hand involves what is
        known as the “computational graph”; each “node” in this graph is a
        variable that depends on other variables (up until the “innermost”
        variable in the function nesting).
      </p>
      <p>
        The way the partial derivative of a function with respect to one of
        those variables is computed, is just by adding up all the paths to get
        to that variable, and multiplying along those paths.
      </p>
      <blockquote>
        Note that the other variables themselves are just nested functions –
        but whether we treat them as their own functions, or as variables of
        another function, depends on the “perspective” we are looking at them
        from.
      </blockquote>
      <p>Here is an example that shows this:</p>

      <ChainRuleTree />

      <p>
        Each “edge” in this graph is known as a “local derivative” – it is
        simply just the partial derivative of the node that we are on, with
        respect to the node that’s “feeding into it”.
      </p>
      <blockquote>
        Note that the “node” term is overloaded: it can refer to both nodes in
        the computational graph and nodes in the neural network – they are not
        the same thing.
      </blockquote>
      <p>
        This approach is great for Calculus class, but is terrible for a
        computer that has to do millions of such computations. There is a
        recursive formula that we can derive from the “normal” method, that is
        mathematically equivalent (like it is also a symbolic formula) but
        significantly more efficient: reverse-mode differentiation.
      </p>
      <p>
        Here’s how it works, in a simple example. Let’s say our function and
        the relationships between the variables (imagine the computational
        graph in your head) are:
      </p>
      <Tex
        display
        tex={String.raw`x = x(s,t),\quad y = y(s,t), \qquad u = u(x,y),\quad v = v(x,y), \qquad z = z(u,v)`}
        narrowUntil="margin"
        narrow={String.raw`\begin{gathered}
x = x(s,t),\quad y = y(s,t), \\
u = u(x,y),\quad v = v(x,y), \\
z = z(u,v)
\end{gathered}`}
      />
      <p>
        {m`x`}, {m`y`}, {m`u`}, {m`v`}, and {m`z`}{" "}
        <strong>are all nodes in the computational graph</strong>.
      </p>
      <p>
        {m`z`} is the “outermost” function that we care about differentiating,
        with respect to each of the variables.
      </p>
      <p>Let’s say we want to compute the partial derivative with respect to {m`s`}:</p>
      <Tex
        display
        tex={String.raw`\frac{\partial z}{\partial s} =
\frac{\partial z}{\partial u}\frac{\partial u}{\partial x}\frac{\partial x}{\partial s}+ \frac{\partial z}{\partial u}\frac{\partial u}{\partial y}\frac{\partial y}{\partial s}+ \frac{\partial z}{\partial v}\frac{\partial v}{\partial x}\frac{\partial x}{\partial s}+ \frac{\partial z}{\partial v}\frac{\partial v}{\partial y}\frac{\partial y}{\partial s}`}
        narrow={String.raw`\begin{aligned}
\frac{\partial z}{\partial s} ={}& \frac{\partial z}{\partial u}\frac{\partial u}{\partial x}\frac{\partial x}{\partial s}+ \frac{\partial z}{\partial u}\frac{\partial u}{\partial y}\frac{\partial y}{\partial s} \\[0.5em]
{}+{}& \frac{\partial z}{\partial v}\frac{\partial v}{\partial x}\frac{\partial x}{\partial s}+ \frac{\partial z}{\partial v}\frac{\partial v}{\partial y}\frac{\partial y}{\partial s}
\end{aligned}`}
      />
      <p>
        This is what you’d do in Calculus class – but how would the more
        efficient reverse-mode autodiff approach do it? Here is the key
        insight:
      </p>
      <p>
        Group the four terms by their last edge. Two end in{" "}
        {m`\dfrac{\partial x}{\partial s}`} and two end in{" "}
        {m`\dfrac{\partial y}{\partial s}`}:
      </p>
      <Tex
        display
        tex={String.raw`\frac{\partial z}{\partial s} =
\underbrace{\left(\frac{\partial z}{\partial u}\frac{\partial u}{\partial x} + \frac{\partial z}{\partial v}\frac{\partial v}{\partial x}\right)}_{\text{all paths from } z \text{ to } x}\frac{\partial x}{\partial s}+\underbrace{\left(\frac{\partial z}{\partial u}\frac{\partial u}{\partial y} + \frac{\partial z}{\partial v}\frac{\partial v}{\partial y}\right)}_{\text{all paths from } z \text{ to } y}\frac{\partial y}{\partial s}`}
        narrow={String.raw`\begin{aligned}
\frac{\partial z}{\partial s} ={}& \underbrace{\left(\frac{\partial z}{\partial u}\frac{\partial u}{\partial x} + \frac{\partial z}{\partial v}\frac{\partial v}{\partial x}\right)}_{\text{all paths from } z \text{ to } x}\frac{\partial x}{\partial s} \\[0.5em]
{}+{}& \underbrace{\left(\frac{\partial z}{\partial u}\frac{\partial u}{\partial y} + \frac{\partial z}{\partial v}\frac{\partial v}{\partial y}\right)}_{\text{all paths from } z \text{ to } y}\frac{\partial y}{\partial s}
\end{aligned}`}
      />
      <p>
        The things in the brackets{" "}
        <strong>
          <em>
            are themselves just other partial derivatives of {m`z`} but with
            respect to other variables
          </em>
        </strong>
        . This is by definition of the partial derivative chain rule.
      </p>
      <p>
        The first group contains the sum of every path from {m`z`} to {m`x`}{" "}
        (and multiplying across those paths), and the second group contains
        every path from {m`z`} to {m`y`}.
      </p>
      <p>So really, we could write it like:</p>
      {dm`\frac{\partial z}{\partial s} = \left(\frac{\partial z}{\partial x}\right)\frac{\partial x}{\partial s} + \left(\frac{\partial z}{\partial y}\right)\frac{\partial y}{\partial s}`}
      <p>
        This formula involves both the partial derivatives of the
        “main” function, {m`z`}, with respect to {m`x`} and {m`y`}, and the
        local derivatives between {m`x`} and {m`s`} and {m`y`} and {m`s`}.
      </p>
      <p>
        Reverse-mode differentiation defines the{" "}
        <strong>
          <em>adjoint</em>
        </strong>{" "}
        (just a fancy term for something super simple) as the partial
        derivative of the “main” function with respect to any variable (in
        other words, with respect to any node in the computational graph). It
        is written with a horizontal bar on top. For example, for {m`x`}, we’d
        write the adjoint as:
      </p>
      {dm`\bar{x} = \frac{\partial z}{\partial x}`}
      <p>
        In the example from above, when we were computing{" "}
        {m`\bar{s}=\frac{\partial z}{\partial s}`}, we had two terms: one for
        each of the two variables that {m`s`} “feeds”. On the computational
        graph, those are just the two nodes that are directly connected to{" "}
        {m`s`} (as in, they “use” {m`s`} directly as an input variable in
        their equation).
      </p>
      <p>
        Why does this matter? Because in order to add up all the possible
        paths to {m`s`} (from {m`z`}, the function we are differentiating), we
        obviously have to also go through every possible path to every node
        that {m`s`} directly feeds – which is quite simply just more adjoints
        themselves.
      </p>
      <p>
        From this, we can define a general-term{" "}
        <strong>
          <em>recursive</em>
        </strong>{" "}
        formula for the adjoint of any of the variables:
      </p>
      <Tex
        display
        tex={String.raw`\boxed{\;\bar{v} \;=\; \sum_{\substack{u \text{ that use } v\\ \text{directly}}} \left(\bar{u}\,\cdot\,\frac{\partial u}{\partial v}\right)\;}
\qquad\text{with}\qquad \bar{z} = 1`}
        narrow={String.raw`\begin{gathered}
\boxed{\;\bar{v} \;=\; \sum_{\substack{u \text{ that use } v\\ \text{directly}}} \left(\bar{u}\,\cdot\,\frac{\partial u}{\partial v}\right)\;} \\[0.7em]
\text{with}\qquad \bar{z} = 1
\end{gathered}`}
      />
      <p>
        This is defined for an arbitrary node/variable, {m`v`}, with respect
        to which we are differentiating {m`z`}.
      </p>
      <p>
        It is self-evident from the example I showed above that the adjoint
        with respect to some variable itself contains the adjoints of the
        nodes that the variable “feeds”, and the “local derivative” between
        those two nodes (which is the “edge” on the computational graph).
      </p>
      <p>
        It should also be obvious why the derivative of {m`z`} with respect to
        itself is {m`1`}!
      </p>

      <AdjointGraph />

      <p>
        Ok, this is great, but what about the local derivatives – how do we
        compute those? There is one local derivative that we have to compute
        for each outgoing connection that {m`v`} has with nodes that it feeds
        directly. So we need to somehow find formulas for all the local
        derivatives in the computational graph.
      </p>
      <p>
        Since the “depth” of variables in the local derivatives is
        just one (like there are no other “intermediary” variables or nesting
        going on), we can simply compute the local derivative formulas
        beforehand, on paper, and then hardcode them into our application!
      </p>
      <p>
        In order to be able to do this, obviously we first need to have our
        formulas for all the different variables – these are the formulas that
        relate the nodes in the computational graph with each other. They are
        simply just the mathematical formulas for the “nested functions”. Here
        is an example of such a set of formulas:
      </p>
      <Tex
        display
        tex={String.raw`x = st,\qquad y = s + t,\qquad u = xy,\qquad v = x + 2y,\qquad z = uv`}
        narrowUntil="margin"
        narrow={String.raw`\begin{gathered}
x = st,\qquad y = s + t, \\
u = xy,\qquad v = x + 2y, \\
z = uv
\end{gathered}`}
      />
      <p>
        These are the formulas (called “node formulas”) relating the different
        variables together and what determine the shape of our computational
        graph. Just as before, {m`x,y,u,v,z`} are each their own nodes in the
        computational graph. {m`z`} is the “main”, outermost function, which
        we want to find the partial derivatives for.
      </p>
      <p>
        What we do is compute each one of the local derivatives, one by one.
        Any two nodes are connected if there’s a dependency between them,
        which is clearly when one of them is an input to the other. So finding
        the local derivatives just means going node formula by node formula,
        and computing the partial derivatives for them by hand, for each
        variable they contain.
      </p>
      <p>
        For the example from above, here’s how it would go, for each of the
        variables:
      </p>
      {dm`\begin{aligned}
u = xy \;&\Rightarrow\; \frac{\partial u}{\partial x} = y,\quad \frac{\partial u}{\partial y} = x \\[0.9em]
v = x + 2y \;&\Rightarrow\; \frac{\partial v}{\partial x} = 1,\quad \frac{\partial v}{\partial y} = 2 \\[0.9em]
z = uv \;&\Rightarrow\; \frac{\partial z}{\partial u} = v,\quad \frac{\partial z}{\partial v} = u \\[0.9em]
x = st \;&\Rightarrow\; \frac{\partial x}{\partial s} = t,\quad \frac{\partial x}{\partial t} = s \\[0.9em]
y = s + t \;&\Rightarrow\; \frac{\partial y}{\partial s} = 1,\quad \frac{\partial y}{\partial t} = 1
\end{aligned}`}

      <LocalDerivativeGraph />

      <p>
        This computation process is simple, but we still had to do
        it by hand and then we’ll hardcode this into our application.
      </p>
      <p>
        So now with these local derivatives computed, I can very easily
        compute the “adjoints”.
      </p>
      <p>
        There are some variables/nodes which do not “depend” on
        anything – they are the “leaf nodes” and are the actual “inputs” to
        the function.
      </p>
      <p>
        For any given point which I want to compute the adjoints for, I first
        have to do a “forward pass” where we plug in the input values (in this
        case they are values for {m`s`} and {m`t`}) and then run through all
        the computations until we compute the output of the “main” function at
        those inputs, saving the intermediate values we computed along the
        way. Then we use those saved values when we begin to recursively
        compute each of the adjoints.
      </p>
      <p>
        Now how does all of this apply to neural networks? For a neural
        network, the leaf nodes are: the input layer activations, all the{" "}
        {m`w`}’s and all the {m`b`}’s, as well as the “label” on the training
        example.
      </p>
      <p>
        The “main” function in this case is the per-example cost function,{" "}
        {m`C`}, whose gradient vector we are trying to compute.
      </p>

      <details className="aside">
        <summary className="control">
          <span className="aside-closed">More information</span>
          <span className="aside-open">Hide</span>
        </summary>
        <div className="prose">
          <p>
            Technically, the computational graph computes a bigger function{" "}
            {m`F(w, b, x, y)`} – so this is the actual “outermost function” that
            we are dealing with – with{" "}
            <strong>
              <em>every</em>
            </strong>{" "}
            leaf as an input (here {m`x`} = the input activations and {m`y`} = the
            label, not the {m`x, y`} from the earlier example). For a specific
            training example with input activations {m`x_0`} and label {m`y_0`},
            the per-example cost function is just{" "}
            {m`C(w,b) = F(w, b, x_0, y_0)`}. Taking the partial derivative with
            respect to one weight {m`w`}:
          </p>
          <Tex
            display
            tex={String.raw`\frac{\partial C}{\partial w} = \lim_{h \to 0} \frac{F(w + h,\ b,\ x_0,\ y_0) - F(w,\ b,\ x_0,\ y_0)}{h} = \frac{\partial F}{\partial w}\Big|_{(w,\,b,\,x_0,\,y_0)}`}
            narrowUntil="margin"
            narrow={String.raw`\begin{aligned}
    \frac{\partial C}{\partial w} &= \lim_{h \to 0} \frac{\begin{gathered}F(w + h, b, x_0, y_0) \\ {}- F(w, b, x_0, y_0)\end{gathered}}{h} \\[0.5em]
    &= \frac{\partial F}{\partial w}\Big|_{(w,\,b,\,x_0,\,y_0)}
    \end{aligned}`}
          />
          <p>
            A partial derivative already holds every other input fixed – it never
            moves {m`x`}, so it can’t tell the difference between <span className="whitespace-nowrap">“{m`x`}</span> is a
            constant” and <span className="whitespace-nowrap">“{m`x`}</span> is a variable that just isn’t moving” (this is
            just the “treat {m`t`} as a constant” rule from Calculus class).
          </p>
          <p>
            So reverse-mode differentiation is technically computing the partial
            derivatives of {m`F`}, but the ones with respect to the weights and
            biases{" "}
            <strong>
              <em>are exactly</em>
            </strong>{" "}
            the partial derivatives of {m`C(w,b)`}, so we are able to use them to
            form the gradient vector for {m`C(w, b)`}. The adjoints of the pixels
            and of {m`y`} are extra information that {m`C(w,b)`} has no use for,
            so we just ignore them – and the gradient vector isn’t “missing”
            anything.
          </p>
          <p>
            So below, we say <span className="whitespace-nowrap">“{m`C`}”</span> when what we really should be saying if we
            wanted to be pedantic is {m`F`}, and then purposely only using some of
            the elements of the gradient vector of {m`F`} and leaving out others –
            but for the sake of clarity, and because it’s such a tiny detail, we
            just pretend we’re working directly with {m`C`} and just implicitly
            ignoring computing/taking the irrelevant gradient-vector components.
          </p>

        </div>
      </details>

      <p>
        We run a forward pass on the neural network, from our perspective by
        feeding in the “inputs” from that training example. From the
        perspective of the cost function itself and the computational graph as
        a whole, the already-set weights and biases for that training example
        are also part of the “inputs”, because they are also leaf nodes. The
        algorithm has no notion of “fed in just now” versus “already sitting
        in memory.”
      </p>
      <p>
        In the forward pass, we need to store the “intermediate values”, which
        are just the values of the non-leaf nodes in the computational graph.
        And obviously, we only store those which we need in the local
        derivative formulas.
      </p>
      <p>
        And then with all those values on hand, the final output {m`C`} is
        calculated, and then the backward pass begins, with the reverse-mode
        differentiation, adjoint-based recursive method that I outlined above,
        the result of which will be the gradient vector that we need for that
        specific per-example cost function {m`C`}, at that specific point in
        parameter space.
      </p>
      <p>
        So the part that you do by hand is having to first compute the
        per-node formulas (so the formulas relating the different variables on
        which the cost function depends, which are the weights and biases and
        such) and then finding the local derivatives by hand-differentiating
        with respect to each variable that each formula gets as an input, and
        then hardcoding that. This varies depending on the network
        architecture – which nodes connect to which, what feeds into what,
        etc. All that stuff varies per-network to some extent (sometimes
        things stay pretty much the same).
      </p>
      <p>
        A reverse-mode{" "}
        <strong>
          <em>automatic</em>
        </strong>{" "}
        differentiation engine would spare you the work of having to manually
        compute the local derivatives and hardcode them – it would just do the
        backward pass for you, using some cool methods, under the hood.
      </p>

      <h2>Example for a Basic Feedforward MLP</h2>

      <p>
        Now here’s an example of how this can be applied to a basic neural
        network. It is a standard densely connected feedforward NN (so each
        node in each layer connects to every node in the layer after it). So
        this is the most “basic” type of architecture. If we were to use a
        different architecture or “wiring” (like for example with a CNN) then
        the node (as in computational graph nodes) formulas below would be
        invalid – we’d have to update them.
      </p>
      <p>We also choose to use quadratic loss.</p>
      <p>
        The defining node formulas for the computational graph that we are
        working with are:
      </p>
      <Tex
        display
        tex={String.raw`\text{(1)}\;\; z^l_j = \sum_k w^l_{jk}\,a^{l-1}_k + b^l_j
\qquad
\text{(2)}\;\; a^l_j = \sigma(z^l_j)
\qquad
\text{(3)}\;\; C = \tfrac12\sum_j \big(a^L_j - y_j\big)^2`}
        narrowUntil="margin"
        narrow={String.raw`\begin{aligned}
&\text{(1)}\;\; z^l_j = \sum_k w^l_{jk}\,a^{l-1}_k + b^l_j \\
&\text{(2)}\;\; a^l_j = \sigma(z^l_j) \\
&\text{(3)}\;\; C = \tfrac12\sum_j \big(a^L_j - y_j\big)^2
\end{aligned}`}
      />
      <p>
        Note that for equations (1) and (3), the index {m`k`} and the index{" "}
        {m`j`} are used to distinguish between different variables that are in
        each iteration of the summation. So what that means is there are{" "}
        {m`k`} different {m`w^l_{jk}`}’s and {m`a^{l-1}_{k}`}’s (where each{" "}
        {m`k`} corresponds to a neuron in the previous layer), and {m`j`}{" "}
        different {m`a^L_j`}’s and {m`y_j`}’s (where each {m`j`} corresponds
        to a neuron in the output layer).
      </p>
      <p>
        So although they share the same letters, there are multiple different
        variables that have the letter{" "}
        <span className="whitespace-nowrap">“{m`w`}”</span> in equation (1) – and the same
        applies to the other variables as well.
      </p>
      <p>
        All of those different pairs, one for each incoming neuron-connection,
        are different variables.
      </p>
      <p>
        Luckily, we don’t need a different formula for each; the local
        derivative formula is reusable across all the variables {m`w`} and{" "}
        {m`a`}:
      </p>
      <ul>
        <li>
          (1) with respect to {m`a^{l-1}_k`}: every term in the sum except{" "}
          {m`w^l_{jk}a^{l-1}_k`} is a constant, so{" "}
          {m`\dfrac{\partial z^l_j}{\partial a^{l-1}_k} = w^l_{jk}`}.
        </li>
        <li>
          (1) with respect to {m`w^l_{jk}`}: by the same reasoning,{" "}
          {m`\dfrac{\partial z^l_j}{\partial w^l_{jk}} = a^{l-1}_k`}.
        </li>
        <li>
          (1) with respect to {m`b^l_j`}:{" "}
          {m`\dfrac{\partial z^l_j}{\partial b^l_j} = 1`}.
        </li>
        <li>
          (2) with respect to {m`z^l_j`}:{" "}
          {m`\dfrac{\partial a^l_j}{\partial z^l_j} = \sigma'(z^l_j)`}. Since{" "}
          {m`\sigma' = \sigma(1-\sigma)`}, this equals{" "}
          {m`a^l_j{(1 - a^l_j)}`}.
        </li>
        <li>
          (3) with respect to {m`a^L_j`}: only the {m`j`}-th term contains it,
          so {m`\dfrac{\partial C}{\partial a^L_j} = a^L_j - y_j`}.
        </li>
      </ul>

      <NetworkLocalDerivatives />

      <p>
        These are the local derivative formulas that we will use when
        hardcoding the adjoint formulas in our code.
      </p>
      <p>
        Now, for each one of the nodes in the computational graph, we can
        write the recursive adjoints formula, with the local derivatives we
        calculated plugged in:
      </p>
      <p>
        #1: Output activation {m`a^L_j`}, used only by {m`C`}:
      </p>
      {dm`\bar{a}^L_j = \frac{\partial C}{\partial a^L_j}= a^L_j - y_j`}
      <p>
        #2: Weighted input {m`z^l_j`}, used only by {m`a^l_j`}:
      </p>
      {dm`\bar{z}^l_j = \bar{a}^l_j\,\sigma'(z^l_j)`}
      <p>
        #3: Hidden activation {m`a^l_j`}{" "}
        <span className="whitespace-nowrap">({m`l < L`})</span>, used by every{" "}
        {m`z^{l+1}_k`}:
      </p>
      {dm`\bar{a}^l_j = \sum_k (\bar{z}^{l+1}_k\, w^{l+1}_{kj})`}
      <p>
        #4: Bias {m`b^l_j`}, used only by {m`z^l_j`}:
      </p>
      {dm`\bar{b}^l_j = \bar{z}^l_j`}
      <p>
        #5: Weight {m`w^l_{jk}`}, used only by {m`z^l_j`}:
      </p>
      {dm`\bar{w}^l_{jk} = \bar{z}^l_j\, a^{l-1}_k`}
      <p>Here they are all at once:</p>
      {dm`\begin{aligned}
&(1)\quad \bar{a}^L_j = a^L_j - y_j \\
&(2)\quad \bar{z}^l_j = \bar{a}^l_j\,\sigma'(z^l_j) \\
&(3)\quad \bar{a}^l_j = \sum_k (\bar{z}^{l+1}_k \,w^{l+1}_{kj}) \qquad (l < L) \\
&(4)\quad \bar{b}^l_j = \bar{z}^l_j \\
&(5)\quad \bar{w}^l_{jk} = \bar{z}^l_j\,a^{l-1}_k
\end{aligned}`}

      <NetworkAdjoints />

      <p>
        Note that these aren’t formulas for only “five” different variables –
        they are formulas for potentially millions of parameters. It’s just
        that we can group them into five different types (and we separate
        between them by the index) and see that each group has the same node
        formulas and adjoint formulas!
      </p>
      <blockquote>
        Without an engine (an autodiff engine like PyTorch), this is the work
        that we do “by hand”: write the node formulas, differentiate each one
        to get the local derivatives, and plug those into the adjoint rule for
        each kind of node. That gives the five formulas, which you then
        hardcode. The derivation is symbolic (done on paper, with indices);
        the code then evaluates the formulas with numbers.
      </blockquote>

      <h2>A Worked Example from Scratch</h2>

      <p>
        To put it all together, here is reverse-mode differentiation done by
        hand, start to finish, for a simple function. Let’s say our node
        formulas are:
      </p>
      {dm`u = xy,\qquad v = x^2,\qquad z = uv`}
      <p>
        So {m`z = x^3y`}, but we won’t ever need that form. {m`x`} and{" "}
        {m`y`} are the leaf nodes, {m`z`} is the “main” function, and we want
        its gradient at the point {m`(x, y) = (2, 3)`}. Here is the
        computational graph:
      </p>

      <BackwardStep label="The computational graph: z at the top, fed by u and v; u is fed by x and y, and v by x alone." />

      <h3>Step 1: The local derivatives</h3>
      <p>
        First, the part we do by hand: differentiate each node formula with
        respect to each of its inputs.
      </p>
      {dm`\begin{aligned}
z = uv \;&\Rightarrow\; \frac{\partial z}{\partial u} = v,\quad \frac{\partial z}{\partial v} = u \\[0.9em]
u = xy \;&\Rightarrow\; \frac{\partial u}{\partial x} = y,\quad \frac{\partial u}{\partial y} = x \\[0.9em]
v = x^2 \;&\Rightarrow\; \frac{\partial v}{\partial x} = 2x
\end{aligned}`}

      <h3>Step 2: The forward pass</h3>
      <p>
        Plug in the inputs and compute every node from the bottom up, saving
        the intermediate values, since the local derivatives above need them:
      </p>
      <Tex
        display
        tex={String.raw`x = 2,\quad y = 3 \qquad\Rightarrow\qquad u = 6,\quad v = 4,\quad z = 24`}
        narrow={String.raw`\begin{gathered}
x = 2,\quad y = 3 \\
\Downarrow \\
u = 6,\quad v = 4,\quad z = 24
\end{gathered}`}
      />
      <p>
        Now the backward pass begins, one adjoint at a time, starting from the
        top.
      </p>

      <h3>Step 3: {m`\bar{z}`}</h3>
      <p>The adjoint of the “main” function with respect to itself is always {m`1`}:</p>
      {dm`\bar{z} = \frac{\partial z}{\partial z} = 1`}

      <BackwardStep current="z" label="z is computed first; nothing else is needed." />

      <h3>Step 4: {m`\bar{u}`}</h3>
      <p>
        {m`u`} feeds only {m`z`}, so its adjoint has a single term: the
        adjoint of {m`z`}, times the local derivative along the edge between
        them.
      </p>
      {dm`\bar{u} = \htmlClass{term-a}{\bar{z}\,\frac{\partial z}{\partial u}} = \bar{z}\cdot v = 1 \cdot 4 = 4`}

      <BackwardStep current="u" label="u's adjoint is computed from z's adjoint, along the edge from u to z." />

      <h3>Step 5: {m`\bar{v}`}</h3>
      <p>
        {m`v`} also feeds only {m`z`}:
      </p>
      {dm`\bar{v} = \htmlClass{term-a}{\bar{z}\,\frac{\partial z}{\partial v}} = \bar{z}\cdot u = 1 \cdot 6 = 6`}

      <BackwardStep current="v" label="v's adjoint is computed from z's adjoint, along the edge from v to z. u is already done." />

      <h3>Step 6: {m`\bar{x}`}</h3>
      <p>
        {m`x`} feeds two nodes, {m`u`} and {m`v`}, so this time the adjoint
        has two terms, one for each node that it feeds:
      </p>
      <Tex
        display
        tex={String.raw`\bar{x} = \htmlClass{term-a}{\bar{u}\,\frac{\partial u}{\partial x}} + \htmlClass{term-b}{\bar{v}\,\frac{\partial v}{\partial x}} = \bar{u}\cdot y + \bar{v}\cdot 2x = 4 \cdot 3 + 6 \cdot 4 = 36`}
        narrow={String.raw`\begin{aligned}
\bar{x} &= \htmlClass{term-a}{\bar{u}\,\frac{\partial u}{\partial x}} + \htmlClass{term-b}{\bar{v}\,\frac{\partial v}{\partial x}} = \bar{u}\cdot y + \bar{v}\cdot 2x \\
&= 4 \cdot 3 + 6 \cdot 4 = 36
\end{aligned}`}
      />

      <BackwardStep current="x" label="x's adjoint is the sum of two terms: one from u's adjoint along the edge from x to u, and one from v's adjoint along the edge from x to v." />

      <h3>Step 7: {m`\bar{y}`}</h3>
      <p>
        {m`y`} feeds only {m`u`}:
      </p>
      {dm`\bar{y} = \htmlClass{term-a}{\bar{u}\,\frac{\partial u}{\partial y}} = \bar{u}\cdot x = 4 \cdot 2 = 8`}

      <BackwardStep current="y" label="y's adjoint is computed from u's adjoint, along the edge from y to u. Every other node is already done." />

      <p>
        Every node now has its adjoint, and the adjoints of the two leaf nodes
        are exactly the components of the gradient vector:
      </p>
      {dm`\nabla z\,(2, 3) = \left(\bar{x},\ \bar{y}\right) = (36,\ 8)`}
      <p>
        As a check, differentiating {m`z = x^3y`} directly gives{" "}
        {m`\frac{\partial z}{\partial x} = 3x^2y = 36`} and{" "}
        {m`\frac{\partial z}{\partial y} = x^3 = 8`}. Same answer – but the
        backward pass never needed that formula. At every step, it only
        multiplied adjoints it already had by local derivatives, and added.
      </p>
    </PostShell>
  );
}
