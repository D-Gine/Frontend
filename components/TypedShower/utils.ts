import { value } from "@/app/characters/types";
import { JSX } from "react";
import { NumberShower } from "./NumberShower";
import { StringShower } from "./StringShower";
import { ListShower } from "./ListShower";
import { EnumShower } from "./EnumShower";
import { DictionaryShower } from "./DictionaryShower";

export const TypeComponents: Record<string, (data: value) => JSX.Element> = {
  number: NumberShower,
  string: StringShower,
  list: ListShower,
  dictionary: DictionaryShower,
  enum: EnumShower,
  enum_tag: EnumShower,
};
