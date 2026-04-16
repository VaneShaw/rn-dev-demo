#import <React/RCTBridgeModule.h>
#import <UIKit/UIKit.h>

@interface DeviceIdentityModule : NSObject <RCTBridgeModule>
@end

@implementation DeviceIdentityModule

RCT_EXPORT_MODULE();

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

RCT_REMAP_METHOD(getDeviceIdentity,
                 resolver:(RCTPromiseResolveBlock)resolve
                 rejecter:(RCTPromiseRejectBlock)reject)
{
  NSUUID *vendorIdentifier = [UIDevice currentDevice].identifierForVendor;
  if (vendorIdentifier == nil) {
    reject(@"device_identity_unavailable", @"当前设备暂时拿不到 identifierForVendor。", nil);
    return;
  }

  NSString *uuidString = vendorIdentifier.UUIDString.lowercaseString;
  resolve(@{
    @"uuid": uuidString,
    @"rawId": uuidString,
    @"source": @"identifierForVendor",
    @"platform": @"ios"
  });
}

@end
