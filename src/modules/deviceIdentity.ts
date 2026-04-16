import { NativeModules, Platform } from 'react-native';

export type DeviceIdentityResult = {
  uuid: string;
  rawId: string;
  source: string;
  platform: string;
};

type DeviceIdentityNativeModule = {
  getDeviceIdentity: () => Promise<DeviceIdentityResult>;
};

const nativeModule = NativeModules.DeviceIdentityModule as
  | DeviceIdentityNativeModule
  | undefined;

export async function getDeviceIdentity(): Promise<DeviceIdentityResult> {
  if (!nativeModule?.getDeviceIdentity) {
    throw new Error(
      `本机 UUID 原生模块未连接成功，请重新编译一次 ${
        Platform.OS === 'ios' ? 'iOS' : 'Android'
      } App。`,
    );
  }

  return nativeModule.getDeviceIdentity();
}
