import { layoutSequence } from "./sequence-layout";
import { createStarterSequence } from "./sequence-model";

export const ARKO_SEQUENCE_DRAG_TYPE = "application/x-arko-sequence";

// A dropped block is centred on the pointer and the starter has the size used for that
const starter = layoutSequence(createStarterSequence());
export const STARTER_SEQUENCE_SIZE = { width: starter.width, height: starter.height };
