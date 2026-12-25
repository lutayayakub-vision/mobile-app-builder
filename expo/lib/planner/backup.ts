import { File, Paths } from "expo-file-system";
import { Platform, Share } from "react-native";

/** Hands the backup to the phone's share sheet: as a file on iPhone, as text on Android. */
export async function shareBackup(json: string, filename: string): Promise<void> {
  if (Platform.OS === "ios") {
    const file = new File(Paths.cache, filename);
    if (file.exists) file.delete();
    file.create();
    file.write(json);
    await Share.share({ url: file.uri });
    return;
  }
  await Share.share({ title: filename, message: json });
}
