import { Dispatch } from "react";

export interface type {
  type_id: string;
  base_type_id: string;
  name?: string;
  base: string;
  restrictions: { [key: string]: any };
  options?: any[];
  item?: type;
}

export interface TypedSetter {
  component: { [key: string]: any };
  setter: Dispatch<any>;
  type_interface: type;
  components?: Record<string, unknown>;
  skipValidation?: boolean;
}
