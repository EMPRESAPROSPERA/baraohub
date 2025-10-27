import { evo } from "../base";
import { InstanceInfo } from "./types";

export async function getInformation(instance: string): Promise<InstanceInfo> {
  const { data } = await evo.get(`/instance/get-information/${instance}`);
  return data;
}

export async function getInstanceStatus(instance: string) {
  const { data } = await evo.get(`/instance/status/${instance}`);
  return data;
}
