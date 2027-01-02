// Firestore ki "pipeline" suvidha ke liye 150 KB ka regex engine aata hai. Pulse pipeline use nahi karta, isliye khaali jagah.
export var RE2JS = { compile: function () { throw new Error("pipelines are not used in Pulse"); } };
