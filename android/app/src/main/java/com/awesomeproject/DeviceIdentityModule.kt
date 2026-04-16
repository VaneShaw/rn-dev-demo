package com.awesomeproject

import android.provider.Settings
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.nio.charset.StandardCharsets
import java.util.UUID

class DeviceIdentityModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DeviceIdentityModule"

  @ReactMethod
  fun getDeviceIdentity(promise: Promise) {
    try {
      val rawId =
        Settings.Secure.getString(
          reactApplicationContext.contentResolver,
          Settings.Secure.ANDROID_ID,
        )

      if (rawId.isNullOrBlank()) {
        promise.reject(
          "device_identity_unavailable",
          "当前设备暂时拿不到 ANDROID_ID。",
        )
        return
      }

      val derivedUuid =
        UUID.nameUUIDFromBytes(rawId.toByteArray(StandardCharsets.UTF_8)).toString()

      val result = Arguments.createMap().apply {
        putString("uuid", derivedUuid)
        putString("rawId", rawId)
        putString("source", "androidIdDerivedUuid")
        putString("platform", "android")
      }

      promise.resolve(result)
    } catch (error: Exception) {
      promise.reject(
        "device_identity_error",
        "获取本机 UUID 失败。",
        error,
      )
    }
  }
}
