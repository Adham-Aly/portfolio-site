/*
 * The project's source, as the post shows it: copied from
 * github.com/Adham-Aly/num-recog-cpp (commit 92afc8f) without changes, except
 * that cmd_train's call to gradientDescent is shown with a batch size of 1000.
 * Every line of the three source files and the pseudocode appears in exactly
 * one excerpt, apart from blank lines between functions.
 */

/** The includes, the types, and the activation function. */
export const network = String.raw`
#include <algorithm>
#include <cstdio>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>
#include <cmath>
#include <random>
#include "cli_helpers.hpp"
#include "mnist.hpp"

using namespace std;

typedef vector<double> vec;
typedef vector<vec> matrix;

struct Network {
    int numLayers;
    vector<int> sizes; // number of neurons in each layer
    vector<matrix> weightsMatrices; // the weights of each neuron in each layer.

    vector<vec> b; // biases of each neuron, for each layer
};

struct SavedValues {
    vector<vec> z; // the preactivations (aka "weighted sums") of the neurons in each layer.
    vector<vec> a; // the activations of the neurons in each layer.
};

struct Gradient {
    vector<matrix> wAdjoint; // dc/dw for each weight for each neuron in each layer
    vector<vec> bAdjoint; // dc/db for each bias for each neuron in each layer
};

struct EvalResult {
    double loss;
    double accuracy;
};

double sigmoid(double z) {
    return 1.0 / (1.0 + exp(-z));
}

double sigmoidPrime(double z) {
    double s = sigmoid(z);
    return s * (1.0 - s);
}
`;
export const datasetSplitting = String.raw`
// this function copies the examples from start up to (but not including) end into a new dataset.
Dataset dataset_splitting(const Dataset& full_dataset, int start, int end) {
    if (start < 0 || start > end || end > static_cast<int>(full_dataset.size())) {
        throw out_of_range("dataset_splitting: invalid range [" + to_string(start) + ", " + to_string(end) + ")");
    }

    Dataset new_dataset;
    new_dataset.rows = full_dataset.rows;
    new_dataset.cols = full_dataset.cols;
    new_dataset.images.reserve(end - start);
    new_dataset.labels.reserve(end - start);

    for (int i = start; i < end; i++) {
        new_dataset.images.push_back(full_dataset.images[i]); // copies all of the image's pixels
        new_dataset.labels.push_back(full_dataset.labels[i]);
    }

    return new_dataset;
}
`;
export const forwardPass = String.raw`
/*
 * Note: the activations of the first layer (layer 0) are verbatim just the "inputLayer" that
 * gets passed in (aka the 28x28 pixels of the image). Layer 0 has no preactivations, because it has
 * no incoming weights or biases.
 */
void forwardPass(vec& inputLayer, Network& net, SavedValues& saved) {
    int layerCount = net.numLayers;

    saved.z = vector<vec>(layerCount);
    saved.a = vector<vec>(layerCount);
    saved.a[0] = inputLayer;

    // we're starting from l = 1, because the input layer activations are already computed
    for (int l = 1; l < layerCount; l++) {
        /*
         * Goal: for each layer (each iteration of this loop) we want to compute all of
         * the activations and preactivations of the neurons of this layer, and then
         * save them to the savedValues for future use.
         */
        matrix& currLayerWeights = net.weightsMatrices[l];
        vec& currLayerBiases = net.b[l];
        int numNeurons = net.sizes[l];

        saved.z[l] = vec(numNeurons);
        saved.a[l] = vec(numNeurons);


        vec& previousLayerActivations = saved.a[l - 1];

        for (int i = 0; i < numNeurons; i++) {
            double sum = 0;
            for (int j = 0; j < net.sizes[l - 1]; j++) {
                sum += currLayerWeights[i][j] * previousLayerActivations[j];
            }

            sum += currLayerBiases[i];

            saved.z[l][i] = sum;
            saved.a[l][i] = sigmoid(sum);
        }
    }
}
`;

/** backwardPass, in four pieces. */
export const backwardStart = String.raw`
void backwardPass(Network& net, SavedValues& saved, Gradient& gradients, vec& y) {
    int layers = net.numLayers;
    /*
     * We store the "zBar" outside the main loop, because the the values of the
     * z adjoints are used between layers - not just within one singular layer.
     */
    vector<vec> zBar(layers);

    for (int i = layers - 1; i > 0; i--) { // loop over layers, from output layer to input layer
        /*
         * size the current layer's zBar vector
         * each neuron has its own associated z Adjoint
         */
        zBar[i] = vec(net.sizes[i]);
        vec aBar(net.sizes[i]);
`;
export const backwardOutput = String.raw`
        if (i == layers - 1) { // check if we are on the output layer.
            /*
             * Compute the a adjoints for the neurons in the output layer.
             * This loops every neuron in the output layer.
            */
            for (int j = 0; j < net.sizes[i]; j++) {
                aBar[j] = saved.a[i][j] - y[j];
            }
`;
export const backwardHidden = String.raw`
        } else {
            // loop over every neuron in the current layer, and calculate its a Adjoint
            for (int j = 0; j < net.sizes[i]; j++) {
                aBar[j] = 0;
                /* Loop over every neuron from the next layer, and use its z adjoints
                 * along with the stored weight that the l+1 neuron has for its connection
                 * with the current neuron.
                */
                for (int k = 0; k < net.sizes[i + 1]; k++) {
                    aBar[j] += zBar[i + 1][k] * net.weightsMatrices[i + 1][k][j];
                }
            }
        }
`;
export const backwardRest = String.raw`
        /*
         * this loop computes and stores the z adjoint for each neuron in the current layer,
         * (including the output layer), and then computes the w and b adjoints and
         * saves them into the passed-in gradient struct.
         */
        for (int j = 0; j < net.sizes[i]; j++) {
            zBar[i][j] = aBar[j] * sigmoidPrime(saved.z[i][j]);
            gradients.bAdjoint[i][j] = zBar[i][j];

            /* Computes the w Adjoints. Requires looping over every activation from the
             * previous layer (which are "stored values" computed from the forward pass).
             * This is because each neuron has "k" associated w Adjoints, where k is the
             * number of neurons from the layer before it.
             */
            for (int k = 0; k < net.sizes[i - 1]; k++) {
                gradients.wAdjoint[i][j][k] = zBar[i][j] * saved.a[i - 1][k];
            }
        }
    }
}
`;
export const buildY = String.raw`
vec build_y(const Dataset& dataset, int example_index) {

    vec y(10, 0);
    y[dataset.labels[example_index]] = 1;

    return y;

}
`;
export const evaluate = String.raw`
EvalResult evaluate(Network& network, Dataset& dataset, SavedValues& savedValues) {
    EvalResult result;

    int num_right = 0;
    double total_cost = 0; // the sum of every example's cost. Gets averaged at the end.

    // loop over every image in the dataset.
    for (int i = 0; i < dataset.size(); i++) {
        forwardPass(dataset.images[i], network, savedValues);

        const vec& outputLayer = savedValues.a[network.numLayers - 1];
        vec y = build_y(dataset, i);

        double prediction_value = -1; // every sigmoid output is above 0, so any output beats this
        int prediction_index = 0;

        /*
         * This loop does two things for each output neuron: it checks whether the neuron has the
         * highest activation so far (aka argmax), and it adds the neuron's part of this example's
         * cost onto total_cost. Once the loop finishes, the whole cost of example i has been added.
         */
        for (int j = 0; j < outputLayer.size(); j++) {
            if (outputLayer[j] > prediction_value) {
                prediction_value = outputLayer[j];
                prediction_index = j;
            }

            double diff = outputLayer[j] - y[j];
            total_cost += 0.5 * diff * diff;
        }

        if (prediction_index == dataset.labels[i]) {
            num_right += 1;
        }
    }

    // cast to double, so that we don't do integer division.
    result.loss = total_cost / static_cast<double>(dataset.size());
    result.accuracy = static_cast<double>(num_right) / static_cast<double>(dataset.size());

    return result;
}
`;
export const initNetwork = String.raw`
// fills the network with random weights and biases. Assumes numLayers and sizes are already set.
void init_network(Network& net, mt19937& rng) {
    net.weightsMatrices = vector<matrix>(net.numLayers);
    net.b = vector<vec>(net.numLayers);

    // we're starting from l = 1, because the input layer has no weights or biases
    for (int l = 1; l < net.numLayers; l++) {
        /*
         * The more neurons the previous layer has, the smaller we make the weights. This
         * keeps the preactivations small, so that the sigmoids don't start out saturated.
         */
        normal_distribution<double> weightDist(0.0, 1.0 / sqrt(net.sizes[l - 1]));
        normal_distribution<double> biasDist(0.0, 1.0);

        net.weightsMatrices[l] = matrix(net.sizes[l], vec(net.sizes[l - 1]));
        net.b[l] = vec(net.sizes[l]);

        for (int i = 0; i < net.sizes[l]; i++) {
            for (int j = 0; j < net.sizes[l - 1]; j++) {
                net.weightsMatrices[l][i][j] = weightDist(rng);
            }
            net.b[l][i] = biasDist(rng);
        }
    }
}
`;
export const updateGradient = String.raw`
/*
 * Adds the example's gradient into the batch's running total. Both structs have the same
 * shape, so we just add every w adjoint and b adjoint to its matching spot.
 */
void update_gradient(Gradient& batch_gradient, const Gradient& perExample_gradient, const Network& net) {
    // we're starting from l = 1, because the input layer has no weights or biases
    for (int l = 1; l < net.numLayers; l++) {
        for (int i = 0; i < net.sizes[l]; i++) {
            for (int j = 0; j < net.sizes[l - 1]; j++) {
                batch_gradient.wAdjoint[l][i][j] += perExample_gradient.wAdjoint[l][i][j];
            }
            batch_gradient.bAdjoint[l][i] += perExample_gradient.bAdjoint[l][i];
        }
    }
}
`;

/** gradientDescent, in three pieces. */
export const descentSetup = String.raw`
void gradientDescent(Network& network, Dataset& full_dataset, mt19937& rng, int batch_size, double learningRate) {
    Dataset training_set = dataset_splitting(full_dataset, 0, 50000);
    Dataset validation_set = dataset_splitting(full_dataset, 50000, 60000);

    SavedValues savedValues;

    vector<int> order(training_set.size());
    iota(order.begin(), order.end(), 0); // fills "order" with 0, 1, 2,...,n

    /*
     * Early stopping: we keep track of the lowest validation loss we've seen so far, and a copy
     * of the network from that epoch. We start the best loss off huge, so that the first epoch
     * always counts as an improvement. If the validation loss doesn't beat the best one for
     * "patience" epochs in a row, we stop training and go back to the best network.
     */
    double best_validation_loss = 1e9;
    Network best_network = network;
    int epochs_without_improvement = 0;
    const int patience = 5;

    int epoch = 0;
    /*
     * We assume we are being fed in a randomly initialized NN.
     * At the start of each epoch, shuffle the training set.
     * We assume that the batch_size passed in divides 50000.
     */

    int num_batches = training_set.size() / batch_size;

    /*
     * Give batch_gradient the same shape as the network's weights and biases, filled with 0s.
     * Layer 0 stays empty, because the input layer has no weights or biases.
     */
    Gradient batch_gradient;
    batch_gradient.wAdjoint.resize(network.numLayers);
    batch_gradient.bAdjoint.resize(network.numLayers);

    for (int l = 1; l < network.numLayers; l++) {
        /*
         * Each neuron in the current layer has its own row of w adjoints, with one w adjoint
         * for each neuron from the layer before it (aka one for each of its weights).
         * This is why the matrix is sizes[l] by sizes[l - 1]. Each neuron only has
         * one bias though, so we only need one b adjoint for each neuron in the layer.
         */
        batch_gradient.wAdjoint[l] = matrix(network.sizes[l], vec(network.sizes[l - 1]));
        batch_gradient.bAdjoint[l] = vec(network.sizes[l]);
    }

    // same shape, also filled with 0s. Will be overwritten by each example, obviously.
    Gradient perExample_gradient = batch_gradient;

    // stays all 0s. Used to reset batch_gradient at the start of each batch.
    const Gradient zero_gradient = batch_gradient;
`;
export const descentLoop = String.raw`
    while (epoch < 10000) {
        // shuffle the training set at the start of each epoch
        shuffle(order.begin(), order.end(), rng);

        /*
         * now loop over each batch, and calculate the average gradient over that
         * batch, and then step.
        */
        for (int i = 0; i < num_batches; i++) {
            batch_gradient = zero_gradient; // clear out the previous batch's gradients

            // now loop over each one of the "examples" in the current batch.
            for (int j = batch_size * i; j < batch_size * (i + 1); j++) {
                // build the one-hot output vector, y.
                vec y = build_y(training_set, order[j]);
                forwardPass(training_set.images[order[j]], network, savedValues);
                backwardPass(network, savedValues, perExample_gradient, y);

                // add this example's gradient into the batch's running total.
                update_gradient(batch_gradient, perExample_gradient, network);
            }

            /*
             * Now step every weight and bias in the opposite direction of its gradient.
             * batch_gradient holds the SUM of the gradients over the batch, so dividing by
             * batch_size turns it into the average. We use l, n, and k here because i and j
             * are already taken by the batch and example loops.
             */
            double stepSize = learningRate / batch_size;

            /*
             * Just as usual, the input layer (l=0) doesn't have weights and biases to
             * adjust - so we start from the second layer (l=1).
             */
            for (int l = 1; l < network.numLayers; l++) {
                // loop over each neuron
                for (int n = 0; n < network.sizes[l]; n++) {
                    // loop over the neuron's associated weights
                    for (int k = 0; k < network.sizes[l - 1]; k++) {
                        network.weightsMatrices[l][n][k] -= stepSize * batch_gradient.wAdjoint[l][n][k];
                    }
                    network.b[l][n] -= stepSize * batch_gradient.bAdjoint[l][n];
                }
            }
        }
`;
export const descentStop = String.raw`
        /*
         * Now run the network on the validation set and print the performance.
         */
        EvalResult results = evaluate(network, validation_set, savedValues);
        cout << "Epoch " << epoch << ": validation loss " << results.loss
             << ", accuracy " << results.accuracy * 100 << "%" << endl;

        if (results.loss < best_validation_loss) {
            // new best, so save a copy of this network and reset the counter.
            best_validation_loss = results.loss;
            best_network = network;
            epochs_without_improvement = 0;
        } else {
            /*
             * The validation loss bounces around a little from epoch to epoch, so one bad
             * epoch doesn't mean we're overfitting. We only stop once it's been "patience"
             * epochs in a row without beating the best loss.
             */
            epochs_without_improvement++;
            if (epochs_without_improvement >= patience) {
                break;
            }
        }

        epoch++;
    }

    // the last few epochs made the network worse, so go back to the best one we saw.
    network = best_network;
}
`;
export const cmdTrain = String.raw`
// Processes the "train" command: builds a random network and trains it on the training set.
int cmd_train(const Args& args) {
    Dataset train = load_mnist(DataDir, "train");
    mt19937 rng(42); // fixed seed, so every run gives the same results

    Network net;
    net.sizes = {train.rows * train.cols, 30, 10}; // 784 inputs, 30 hidden neurons, 10 outputs
    net.numLayers = net.sizes.size();

    init_network(net, rng);
    gradientDescent(net, train, rng, 1000, 3.0); // batch size 1000, learning rate 3.0

    return 0;
}
`;
export const main = String.raw`
int main(int argc, char* argv[]) {
    const Args args(argv + 1, argv + argc); // fills the args vector.

    if (!args.empty() && args[0] == "show") {
        return cmd_show(args);
    }
    if (!args.empty() && args[0] == "train") {
        return cmd_train(args);
    }
    cerr << "usage: ./mnist show [--index N]\n"
         << "       ./mnist train\n";

    return 0;
}
`;

/** mnist.hpp, up to print_digit. */
export const loadMnist = String.raw`
#pragma once

#include <cstddef>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

// rows/cols are each image's height/width in pixels (28x28 for MNIST)
struct Dataset {
    std::vector<std::vector<double>> images;
    std::vector<int> labels;
    int rows = 0;
    int cols = 0;

    std::size_t size() const {
        return labels.size();
    }
};
// reads four bytes at a time - reads four bytes from a big-endian binary file
/*
Note: endianness only matters for values that are more than one byte. This is why
this function is only used for the header values, but not for the image data - because
each pixel in the image is a single byte only.
*/
inline std::uint32_t read_u32_be(std::ifstream& in) {
    unsigned char b[4];
    in.read(reinterpret_cast<char*>(b), 4);

    if (!in) throw std::runtime_error("unexpected end of file while reading the header");

    return (std::uint32_t(b[0]) << 24) | (std::uint32_t(b[1]) << 16) |
                        (std::uint32_t(b[2]) << 8) | std::uint32_t(b[3]);
}

inline std::vector<std::vector<double>> load_images(const std::string& path, int& rows, int& cols) {
    std::ifstream in(path, std::ios::binary);
    if (!in) {
        throw std::runtime_error("cannot open " + path);
    }

    if (read_u32_be(in) != 2051) {
        throw std::runtime_error(path + " is not an idx image file.");
    }

    const std::uint32_t count = read_u32_be(in);
    rows = static_cast<int>(read_u32_be(in));
    cols = static_cast<int>(read_u32_be(in));

    const std::size_t pixels = static_cast<std::size_t>(rows) * static_cast<std::size_t>(cols);
    std::vector<std::vector<double>> images(count, std::vector<double>(pixels));
    std::vector<unsigned char> buffer(pixels);

    for (std::uint32_t i = 0; i < count; i++) {
        in.read(reinterpret_cast<char*>(buffer.data()), static_cast<std::streamsize>(pixels));

        if (!in) {
            throw std::runtime_error(path + " file ended early");
        }

        for (std::size_t p = 0; p < pixels; p++) {
            images[i][p] = buffer[p] / 255.0;
        }
    }

    return images;
}

inline std::vector<int> load_labels(const std::string& path) {
    std::ifstream in(path, std::ios::binary);
    if (!in) {
        throw std::runtime_error("cannot open " + path);
    }

    if (read_u32_be(in) != 2049) {
        throw std::runtime_error(path + " is not an idx label file");
    }

    const std::uint32_t count = read_u32_be(in);

    std::vector<unsigned char> buffer(count);
    in.read(reinterpret_cast<char*>(buffer.data()), static_cast<std::streamsize>(count));
    if (!in) {
        throw std::runtime_error(path + " file ended early");
    }

    return std::vector<int>(buffer.begin(), buffer.end());
}


/*
 * This function actually returns the data structure containing the dataset in the
 * nice vector/container array form that the code will actually be able to read and work with.
 * Basically this is the final step from processing the raw data binaries, to producing the
 * actual arrays that contain the data the code will be able to operate on.
*/
inline Dataset load_mnist(const std::string& dir, const std::string& prefix) {
    Dataset d;

    d.images = load_images(dir + "/" + prefix + "-images-idx3-ubyte", d.rows, d.cols);
    d.labels = load_labels(dir + "/" + prefix + "-labels-idx1-ubyte");

    if (d.images.size() != d.labels.size()) {
        throw std::runtime_error("image and label counts differ for " + prefix);
    }
    return d;
}
`;
export const printDigit = String.raw`
// This is a purely optional function that just demos something cool!
inline void print_digit(const std::vector<double>& image, int rows, int cols) {
    const std::string ramp = " .:-=+*#%@"; // 10 shades, from 0.0 up to 1.0
    for (int r = 0; r < rows; ++r) {
        for (int c = 0; c < cols; ++c) {
            const double v = image[static_cast<std::size_t>(r * cols + c)];
            const char ch = ramp[static_cast<std::size_t>(v * 9.0 + 0.5)];
            std::cout << ch << ch;
        }
        std::cout << '\n';
    }
}
`;

/** cli_helpers.hpp, whole. */
export const cliHelpers = String.raw`
#pragma once

#include <cstddef>
#include <exception>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>

#include "mnist.hpp"

using Args = std::vector<std::string>;

/*
this function finds the number that comes after whatever flag "--name" that I pass into it.
For example: for "--test 67", the number this function returns is "67".
It loops through the args, and stops at the first match - returning a fallback if it can't
find a match.
*/
inline double option(const Args& args, const std::string& name, double fallback) {
    for (std::size_t i = 0; i + 1 < args.size(); i++) {
        if (args[i] != "--" + name) continue;

        double value = 0.0;
        try {
            value = std::stod(args[i + 1]);

        } catch (const std::exception&) {
            throw std::runtime_error("--" + name + " expects a number, got \"" + args[i + 1] + "\"");
        }

        if (value < 0) throw std::runtime_error("--" + name + " must not be negative!");

        return value;
    }

    return fallback;
}

// makes the code process the "--index" flag and the value passed to it.
inline std::size_t process_index_flag(const Args& args, std::size_t size) {
    const double index = option(args, "index", 0);

    if (index >= static_cast<double>(size))
        throw std::runtime_error("--index must be between 0 and " + std::to_string(size - 1));

    return static_cast<std::size_t>(index);
}

const std::string DataDir = "data"; // where the four MNIST files live relative to root

// Processes the "show" command, after which it then expects an "--index [N]" to be passed
// afterwards.
inline int cmd_show(const Args& args) {
    const Dataset train = load_mnist(DataDir, "train");
    const std::size_t index = process_index_flag(args, train.size());

    std::cout << "Loaded " << train.size() << " training images of "
              << train.rows << "x" << train.cols << " pixels.\n";

    std::cout << "Image #" << index << " is labelled " << train.labels[index] << ":\n";

    print_digit(train.images[index], train.rows, train.cols);
    return 0;
}
`;

/** learning-algorithm.md, whole: the plan, in pseudocode. */
export const plan = String.raw`
class Layer {
  ...
}


class Network {
  vector<Layer> layers;

}

mynn = vector<Layer>;

Setup() {
  Initialize all the weights and biases to a random value.
}




Choose a batch size, m.
Randomly choose the batch.
epoch = 0

while (Continue Training Condition == true) {
  randomly shuffle the training examples into batches
  for each batch {
    gradient so far = vector<int>(batch-size);
    for each training example in the current batch {
      forward_pass(mynn)
      backward_pass(mynn, gradient so far) // updates gradient so far

    }

    divide gradient so far by batch size
    for every parameter, update it by the corresponding entry in the gradient vector
  }

  epoch++
}
`;

/** backwardPass whole, without its comments (they are in the pieces above). */
export const backwardBare = String.raw`
void backwardPass(Network& net, SavedValues& saved, Gradient& gradients, vec& y) {
    int layers = net.numLayers;
    vector<vec> zBar(layers);

    for (int i = layers - 1; i > 0; i--) {
        zBar[i] = vec(net.sizes[i]);
        vec aBar(net.sizes[i]);
        if (i == layers - 1) {
            for (int j = 0; j < net.sizes[i]; j++) {
                aBar[j] = saved.a[i][j] - y[j];
            }
        } else {
            for (int j = 0; j < net.sizes[i]; j++) {
                aBar[j] = 0;
                for (int k = 0; k < net.sizes[i + 1]; k++) {
                    aBar[j] += zBar[i + 1][k] * net.weightsMatrices[i + 1][k][j];
                }
            }
        }

        for (int j = 0; j < net.sizes[i]; j++) {
            zBar[i][j] = aBar[j] * sigmoidPrime(saved.z[i][j]);
            gradients.bAdjoint[i][j] = zBar[i][j];

            for (int k = 0; k < net.sizes[i - 1]; k++) {
                gradients.wAdjoint[i][j][k] = zBar[i][j] * saved.a[i - 1][k];
            }
        }
    }
}
`;
