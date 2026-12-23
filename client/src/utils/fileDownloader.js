import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import api, { DEFAULT_API_URL, TOKEN_KEY } from '../api/client';

const DOWNLOAD_DIR_KEY = '@handbooknwu_download_dir_uri';

export const getMimeTypeForFilename = (filename = '') => {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.docx')) {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (lower.endsWith('.doc')) return 'application/msword';
  return 'application/octet-stream';
};

/**
 * Performs an authentic direct download to device storage (Downloads folder on Android
 * via Storage Access Framework, Documents on iOS, browser download on Web) without
 * opening the OS Share sheet.
 */
export const downloadFileAuthentically = async ({ endpointPath, filename, mimeType }) => {
  const safeName = (filename || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
  const resolvedMime = mimeType || getMimeTypeForFilename(safeName);

  // 1. Web: native browser file download
  if (Platform.OS === 'web') {
    const res = await api.get(endpointPath, { responseType: 'blob' });
    const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: resolvedMime }));
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', safeName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
    return { saved: true, filename: safeName, locationLabel: 'Downloads' };
  }

  // 2. Download authenticated binary into temporary cache first
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  const fullUrl = `${DEFAULT_API_URL}${endpointPath}`;
  const cacheUri = `${FileSystem.cacheDirectory}${Date.now()}_${safeName}`;

  const result = await FileSystem.downloadAsync(fullUrl, cacheUri, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (result.status !== 200) {
    throw new Error(`Server returned status ${result.status}`);
  }

  // 3. Android: authentic direct save to Downloads/selected folder via StorageAccessFramework
  if (Platform.OS === 'android') {
    const SAF = FileSystem.StorageAccessFramework;
    const base64Data = await FileSystem.readAsStringAsync(result.uri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const writeToDirectory = async (dirUri) => {
      const destUri = await SAF.createFileAsync(dirUri, safeName, resolvedMime);
      await FileSystem.writeAsStringAsync(destUri, base64Data, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return destUri;
    };

    let savedDirUri = await AsyncStorage.getItem(DOWNLOAD_DIR_KEY);
    let destUri = null;

    if (savedDirUri) {
      try {
        destUri = await writeToDirectory(savedDirUri);
      } catch {
        // Saved folder permission may have been revoked; re-request cleanly
        savedDirUri = null;
        await AsyncStorage.removeItem(DOWNLOAD_DIR_KEY);
      }
    }

    if (!destUri) {
      const initialUri = SAF.getUriForDirectoryInRoot('Download');
      const permission = await SAF.requestDirectoryPermissionsAsync(initialUri);
      if (!permission.granted) {
        await FileSystem.deleteAsync(result.uri, { idempotent: true });
        return { saved: false, cancelled: true, filename: safeName };
      }
      await AsyncStorage.setItem(DOWNLOAD_DIR_KEY, permission.directoryUri);
      destUri = await writeToDirectory(permission.directoryUri);
    }

    await FileSystem.deleteAsync(result.uri, { idempotent: true });
    return {
      saved: true,
      filename: safeName,
      uri: destUri,
      locationLabel: 'Downloads folder',
    };
  }

  // 4. iOS: save directly into app Documents directory
  const docUri = `${FileSystem.documentDirectory}${safeName}`;
  await FileSystem.copyAsync({ from: result.uri, to: docUri });
  await FileSystem.deleteAsync(result.uri, { idempotent: true });
  return {
    saved: true,
    filename: safeName,
    uri: docUri,
    locationLabel: 'Device Documents',
  };
};
