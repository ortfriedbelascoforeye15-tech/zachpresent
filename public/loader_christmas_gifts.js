/**
 * Zach Christmas Present
 * A thank-you note from Zach to everyone who claimed a holiday gift.
 */
(function (root) {
  var thankYouNote = [
    "Dear friend,",
    "",
    "Thank you for being part of this Christmas.",
    "",
    "I put this giveaway together as a small way to share the season with you. Every piece in the vault was chosen by hand, and I am covering the gas so your present can arrive in your wallet with nothing asked in return.",
    "",
    "I hope it brings you a little joy, and that the year ahead is kind to you and the people you love.",
    "",
    "With warmth and gratitude,",
    "Zach",
  ].join("\n");

  root.ZACH_CHRISTMAS_THANK_YOU = {
    author: "Zach",
    title: "A note from Zach",
    message: thankYouNote,
  };
})(typeof window !== "undefined" ? window : globalThis);
