"""
Inyecta en el proyecto Android (que genera `flutter create`):
  1. Los permisos de notificaciones/alarmas en AndroidManifest.xml
  2. Los receivers del plugin android_alarm_manager_plus
  3. El "core library desugaring" que exige flutter_local_notifications 17

Se ejecuta en la nube (GitHub Actions). No tienes que tocarlo.
"""
import pathlib
import sys

# ---------------------------------------------------------------------------
# 1 y 2) AndroidManifest.xml
# ---------------------------------------------------------------------------
man = pathlib.Path("android/app/src/main/AndroidManifest.xml")
if not man.exists():
    print("ERROR: no se encontró AndroidManifest.xml")
    sys.exit(1)

m = man.read_text(encoding="utf-8")

perms = (
    '    <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>\n'
    '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM"/>\n'
    '    <uses-permission android:name="android.permission.USE_EXACT_ALARM"/>\n'
    '    <uses-permission android:name="android.permission.WAKE_LOCK"/>\n'
    '    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>\n'
    '    <uses-permission android:name="android.permission.FOREGROUND_SERVICE"/>\n'
    '    <uses-permission android:name="android.permission.VIBRATE"/>\n'
)

receivers = (
    '        <service\n'
    '            android:name="dev.fluttercommunity.plus.androidalarmmanager.AlarmService"\n'
    '            android:permission="android.permission.BIND_JOB_SERVICE"\n'
    '            android:exported="false"/>\n'
    '        <receiver\n'
    '            android:name="dev.fluttercommunity.plus.androidalarmmanager.AlarmBroadcastReceiver"\n'
    '            android:exported="false"/>\n'
    '        <receiver\n'
    '            android:name="dev.fluttercommunity.plus.androidalarmmanager.RebootBroadcastReceiver"\n'
    '            android:exported="false">\n'
    '            <intent-filter>\n'
    '                <action android:name="android.intent.action.BOOT_COMPLETED"/>\n'
    '            </intent-filter>\n'
    '        </receiver>\n'
)

if "POST_NOTIFICATIONS" not in m:
    m = m.replace("<application", perms + "    <application", 1)
if "AlarmBroadcastReceiver" not in m:
    m = m.replace("</application>", receivers + "    </application>", 1)

man.write_text(m, encoding="utf-8")
print("AndroidManifest.xml parcheado.")

# ---------------------------------------------------------------------------
# 3) build.gradle -> core library desugaring (Groovy o Kotlin DSL)
# ---------------------------------------------------------------------------
groovy = pathlib.Path("android/app/build.gradle")
kts = pathlib.Path("android/app/build.gradle.kts")

if groovy.exists():
    g = groovy.read_text(encoding="utf-8")
    if "coreLibraryDesugaringEnabled" not in g:
        g = g.replace(
            "compileOptions {",
            "compileOptions {\n        coreLibraryDesugaringEnabled true",
            1,
        )
    if "desugar_jdk_libs" not in g:
        g = g.rstrip() + (
            "\n\ndependencies {\n"
            "    coreLibraryDesugaring 'com.android.tools:desugar_jdk_libs:2.1.4'\n"
            "}\n"
        )
    groovy.write_text(g, encoding="utf-8")
    print("build.gradle (Groovy) parcheado.")
elif kts.exists():
    g = kts.read_text(encoding="utf-8")
    if "isCoreLibraryDesugaringEnabled" not in g:
        g = g.replace(
            "compileOptions {",
            "compileOptions {\n        isCoreLibraryDesugaringEnabled = true",
            1,
        )
    if "desugar_jdk_libs" not in g:
        g = g.rstrip() + (
            "\n\ndependencies {\n"
            '    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")\n'
            "}\n"
        )
    kts.write_text(g, encoding="utf-8")
    print("build.gradle.kts (Kotlin) parcheado.")
else:
    print("ERROR: no se encontró build.gradle ni build.gradle.kts")
    sys.exit(1)

print("Listo.")
