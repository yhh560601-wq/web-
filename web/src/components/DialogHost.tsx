import { useDialog } from "../state/DialogContext";
import { PoemDialog } from "./PoemDialog";
import { PoetDialog } from "./PoetDialog";

export function DialogHost() {
  const { poemId, poetId } = useDialog();
  if (poemId) return <PoemDialog key={poemId} poemId={poemId} />;
  if (poetId) return <PoetDialog key={poetId} poetId={poetId} />;
  return null;
}
