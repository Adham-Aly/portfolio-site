/*
 * What the program printed, copied from a terminal (trailing spaces, and the
 * empty rows above and below the digit, taken out).
 */

/** ./mnist show --index 0 */
export const showOutput = String.raw`
Loaded 60000 training images of 28x28 pixels.
Image #0 is labelled 5:
                          ......==++**..**@@@@==
                ....--++**@@@@@@@@@@%%**@@@@##::
              ::%%@@@@@@@@@@@@@@@@@@------::..
              ..%%@@@@@@@@@@##**@@@@
                --**==@@@@##    ::++
                      ++@@--
                      ++@@##
                        ##@@::
                        ..@@%%**==
                          --%%@@@@==..
                            ::##@@@@++..
                              ..--@@@@##
                                  @@@@@@::
                            ::++**@@@@##
                        ..++%%@@@@@@@@**
                    ..==%%@@@@@@@@##--
                ..::%%@@@@@@@@##--
            ..**%%@@@@@@@@##--
        ::**%%@@@@@@@@@@++
        ++@@@@@@##++++..
`;

/** ./mnist train, with a batch size of 1000: the first and last epochs. */
export const trainOutput = String.raw`
Epoch 0: validation loss 0.304018, accuracy 68.74%
Epoch 1: validation loss 0.186689, accuracy 84.37%
Epoch 2: validation loss 0.137064, accuracy 88.48%
Epoch 3: validation loss 0.112247, accuracy 89.87%
Epoch 4: validation loss 0.0982916, accuracy 90.58%
Epoch 5: validation loss 0.0896316, accuracy 90.98%
Epoch 6: validation loss 0.0837091, accuracy 91.21%
Epoch 7: validation loss 0.0789772, accuracy 91.6%
Epoch 8: validation loss 0.0752023, accuracy 91.85%
Epoch 9: validation loss 0.0725371, accuracy 91.99%
Epoch 10: validation loss 0.0701178, accuracy 92.31%
Epoch 11: validation loss 0.0680493, accuracy 92.48%
...
Epoch 231: validation loss 0.0344068, accuracy 96.09%
Epoch 232: validation loss 0.0344154, accuracy 96.05%
Epoch 233: validation loss 0.0343691, accuracy 96.03%
Epoch 234: validation loss 0.0343982, accuracy 96.06%
Epoch 235: validation loss 0.0343836, accuracy 96.04%
Epoch 236: validation loss 0.0343722, accuracy 96.03%
Epoch 237: validation loss 0.0343884, accuracy 96.01%
Epoch 238: validation loss 0.0344103, accuracy 95.97%
`;
