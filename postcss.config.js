import postcssDiscardComments from "postcss-discard-comments";
import postcssPresetEnv from "postcss-preset-env";

export default {
  plugins: [
    postcssPresetEnv({
      browsers: ["defaults", "iOS >= 15", "Safari >= 15"],
      "nesting-rules": true,
      features: {
        "cascade-layers": false,
        "logical-properties-and-values": false,
        clamp: false,
      },
    }),
    postcssDiscardComments({
      removeAll: true,
    }),
  ],
};
