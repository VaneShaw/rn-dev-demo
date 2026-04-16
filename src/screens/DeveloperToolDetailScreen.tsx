import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { getToolDefinition } from '../features/developerTools';
import {
  buildDeepLinkUrl,
  clearDeepLinkHistory,
  getDeepLinkHistory,
  parseDeepLinkUrl,
  subscribeDeepLinkHistory,
  type DeepLinkRecord,
} from '../features/deepLinkTool';
import {
  getDeviceIdentity,
  type DeviceIdentityResult,
} from '../modules/deviceIdentity';
import type { RootStackParamList } from '../navigation/types';

const SAMPLE_JSON = `{
  "tool": "developer-toolbox",
  "platform": "react-native",
  "features": ["json", "timestamp", "codec"],
  "active": true
}`;

const SAMPLE_CODEC_TEXT = 'hello 工具箱';
const DEFAULT_TIMESTAMP = String(Date.now());
const DEFAULT_DATE_TEXT = formatForDateInput(new Date());
const SAMPLE_DEEP_LINK = 'awesomeproject://toolbox/open?tool=json&from=debug';
const SAMPLE_WEB_LINK = 'https://example.com/tools/open?tool=json&from=debug';
const SAMPLE_DEEP_LINK_QUERY = `{
  "tool": "json",
  "from": "debug"
}`;

type Props = NativeStackScreenProps<RootStackParamList, 'ToolDetail'>;

function DeveloperToolDetailScreen({ route, navigation }: Props): React.JSX.Element {
  const tool = useMemo(
    () => getToolDefinition(route.params.toolId),
    [route.params.toolId],
  );

  const [jsonInput, setJsonInput] = useState(SAMPLE_JSON);
  const [jsonMessage, setJsonMessage] = useState('可以直接粘贴 JSON 并执行格式化或压缩。');
  const [jsonTone, setJsonTone] = useState<'neutral' | 'success' | 'error'>(
    'neutral',
  );

  const [timestampInput, setTimestampInput] = useState(DEFAULT_TIMESTAMP);
  const [dateInput, setDateInput] = useState(DEFAULT_DATE_TEXT);

  const [codecInput, setCodecInput] = useState(SAMPLE_CODEC_TEXT);
  const [codecOutput, setCodecOutput] = useState(base64Encode(SAMPLE_CODEC_TEXT));
  const [codecMessage, setCodecMessage] = useState('支持 Base64 和 URL 编解码。');
  const [codecTone, setCodecTone] = useState<'neutral' | 'success' | 'error'>(
    'neutral',
  );
  const [uuidCountInput, setUuidCountInput] = useState('3');
  const [uuidOutput, setUuidOutput] = useState(() => generateUuidList(3).join('\n'));
  const [uuidMessage, setUuidMessage] = useState('支持一次生成 1 到 20 个 UUID。');
  const [uuidTone, setUuidTone] = useState<'neutral' | 'success' | 'error'>(
    'neutral',
  );
  const [uuidValidationInput, setUuidValidationInput] = useState('');
  const [uuidValidationMessage, setUuidValidationMessage] = useState(
    '输入一个 UUID，检查是否符合标准 v4 / RFC4122 格式。',
  );
  const [uuidValidationTone, setUuidValidationTone] = useState<
    'neutral' | 'success' | 'error'
  >('neutral');
  const [deviceIdentity, setDeviceIdentity] = useState<DeviceIdentityResult | null>(
    null,
  );
  const [deviceIdentityMessage, setDeviceIdentityMessage] = useState(
    'iOS 返回 identifierForVendor；Android 返回基于 ANDROID_ID 派生的稳定 UUID。',
  );
  const [deviceIdentityTone, setDeviceIdentityTone] = useState<
    'neutral' | 'success' | 'error'
  >('neutral');
  const [isLoadingDeviceIdentity, setIsLoadingDeviceIdentity] = useState(false);
  const [jwtInput, setJwtInput] = useState(() => createSampleJwt());
  const [deepLinkInput, setDeepLinkInput] = useState(SAMPLE_DEEP_LINK);
  const [deepLinkMessage, setDeepLinkMessage] = useState(
    '支持解析链接、检测能否唤起、直接打开，并回看应用最近收到的 Deep Link。',
  );
  const [deepLinkTone, setDeepLinkTone] = useState<
    'neutral' | 'success' | 'error'
  >('neutral');
  const [deepLinkSchemeInput, setDeepLinkSchemeInput] = useState(
    'awesomeproject',
  );
  const [deepLinkHostInput, setDeepLinkHostInput] = useState('toolbox');
  const [deepLinkPathInput, setDeepLinkPathInput] = useState('/open');
  const [deepLinkQueryInput, setDeepLinkQueryInput] = useState(
    SAMPLE_DEEP_LINK_QUERY,
  );
  const [deepLinkFragmentInput, setDeepLinkFragmentInput] = useState('');
  const [deepLinkHistory, setDeepLinkHistory] = useState(() => getDeepLinkHistory());

  const timestampResult = useMemo(
    () => parseTimestampInput(timestampInput),
    [timestampInput],
  );
  const dateResult = useMemo(() => parseDateInput(dateInput), [dateInput]);
  const timezoneLabel = useMemo(() => getTimezoneLabel(), []);
  const jwtResult = useMemo(() => parseJwtInput(jwtInput), [jwtInput]);
  const deepLinkParseResult = useMemo(
    () => parseDeepLinkInput(deepLinkInput),
    [deepLinkInput],
  );
  const deepLinkBuilderResult = useMemo(
    () =>
      buildDeepLinkPreview({
        scheme: deepLinkSchemeInput,
        host: deepLinkHostInput,
        path: deepLinkPathInput,
        queryParamsText: deepLinkQueryInput,
        fragment: deepLinkFragmentInput,
      }),
    [
      deepLinkFragmentInput,
      deepLinkHostInput,
      deepLinkPathInput,
      deepLinkQueryInput,
      deepLinkSchemeInput,
    ],
  );

  useEffect(() => {
    return subscribeDeepLinkHistory(() => {
      setDeepLinkHistory(getDeepLinkHistory());
    });
  }, []);

  const handleFormatJson = useCallback(() => {
    try {
      const formatted = JSON.stringify(JSON.parse(jsonInput), null, 2);
      setJsonInput(formatted);
      setJsonTone('success');
      setJsonMessage('JSON 已按 2 空格格式化。');
    } catch (error) {
      setJsonTone('error');
      setJsonMessage(getErrorMessage(error));
    }
  }, [jsonInput]);

  const handleMinifyJson = useCallback(() => {
    try {
      const minified = JSON.stringify(JSON.parse(jsonInput));
      setJsonInput(minified);
      setJsonTone('success');
      setJsonMessage('JSON 已压缩为单行。');
    } catch (error) {
      setJsonTone('error');
      setJsonMessage(getErrorMessage(error));
    }
  }, [jsonInput]);

  const handleValidateJson = useCallback(() => {
    try {
      JSON.parse(jsonInput);
      setJsonTone('success');
      setJsonMessage('JSON 结构有效。');
    } catch (error) {
      setJsonTone('error');
      setJsonMessage(getErrorMessage(error));
    }
  }, [jsonInput]);

  const handleResetTimestamp = useCallback(() => {
    const now = new Date();
    setTimestampInput(String(now.getTime()));
    setDateInput(formatForDateInput(now));
  }, []);

  const handleCodec = useCallback(
    (mode: 'base64Encode' | 'base64Decode' | 'urlEncode' | 'urlDecode') => {
      try {
        let nextValue = '';

        if (mode === 'base64Encode') {
          nextValue = base64Encode(codecInput);
        } else if (mode === 'base64Decode') {
          nextValue = base64Decode(codecInput);
        } else if (mode === 'urlEncode') {
          nextValue = encodeURIComponent(codecInput);
        } else {
          nextValue = decodeURIComponent(codecInput);
        }

        setCodecOutput(nextValue);
        setCodecTone('success');
        setCodecMessage(getCodecSuccessMessage(mode));
      } catch (error) {
        setCodecTone('error');
        setCodecMessage(getErrorMessage(error));
      }
    },
    [codecInput],
  );

  const handleGenerateUuid = useCallback(() => {
    const trimmed = uuidCountInput.trim();
    const nextCount = Number(trimmed || '1');

    if (
      !/^\d+$/.test(trimmed || '1') ||
      !Number.isInteger(nextCount) ||
      nextCount < 1 ||
      nextCount > 20
    ) {
      setUuidTone('error');
      setUuidMessage('生成数量只支持 1 到 20 的整数。');
      return;
    }

    const generated = generateUuidList(nextCount);
    setUuidOutput(generated.join('\n'));
    setUuidValidationInput(generated[0] ?? '');
    setUuidTone('success');
    setUuidMessage(`已生成 ${nextCount} 个 UUID。`);
  }, [uuidCountInput]);

  const handleValidateUuid = useCallback(() => {
    const trimmed = uuidValidationInput.trim();

    if (!trimmed) {
      setUuidValidationTone('neutral');
      setUuidValidationMessage('输入一个 UUID，检查是否符合标准 v4 / RFC4122 格式。');
      return;
    }

    if (isValidUuid(trimmed)) {
      setUuidValidationTone('success');
      setUuidValidationMessage('UUID 格式有效。');
      return;
    }

    setUuidValidationTone('error');
    setUuidValidationMessage('当前字符串不是合法的 UUID。');
  }, [uuidValidationInput]);

  const handleLoadDeviceIdentity = useCallback(async () => {
    setIsLoadingDeviceIdentity(true);

    try {
      const result = await getDeviceIdentity();
      setDeviceIdentity(result);
      setUuidValidationInput(result.uuid);
      setDeviceIdentityTone('success');
      setDeviceIdentityMessage('已获取本机 UUID，并自动回填到下方校验输入框。');
    } catch (error) {
      setDeviceIdentity(null);
      setDeviceIdentityTone('error');
      setDeviceIdentityMessage(getErrorMessage(error));
    } finally {
      setIsLoadingDeviceIdentity(false);
    }
  }, []);

  const handleLoadSampleJwt = useCallback(() => {
    setJwtInput(createSampleJwt());
  }, []);

  const handleLoadDeepLinkSample = useCallback((url: string, message: string) => {
    setDeepLinkInput(url);
    setDeepLinkTone('neutral');
    setDeepLinkMessage(message);
  }, []);

  const handleCheckDeepLink = useCallback(async () => {
    const trimmed = deepLinkInput.trim();

    if (!trimmed) {
      setDeepLinkTone('error');
      setDeepLinkMessage('请先输入要检测的 Deep Link。');
      return;
    }

    try {
      const supported = await Linking.canOpenURL(trimmed);
      setDeepLinkTone(supported ? 'success' : 'error');
      setDeepLinkMessage(
        supported
          ? '当前系统声明可以处理这个链接，可以继续直接打开。'
          : '系统未声明可处理这个链接。iOS / Android 对 canOpenURL 都有白名单限制。',
      );
    } catch (error) {
      setDeepLinkTone('error');
      setDeepLinkMessage(getErrorMessage(error));
    }
  }, [deepLinkInput]);

  const handleOpenDeepLink = useCallback(async () => {
    const trimmed = deepLinkInput.trim();

    if (!trimmed) {
      setDeepLinkTone('error');
      setDeepLinkMessage('请先输入要打开的 Deep Link。');
      return;
    }

    try {
      await Linking.openURL(trimmed);
      setDeepLinkTone('success');
      setDeepLinkMessage('已触发打开请求。如果当前 app 支持这个 scheme，最近收到区域会记录本次链接。');
    } catch (error) {
      setDeepLinkTone('error');
      setDeepLinkMessage(getErrorMessage(error));
    }
  }, [deepLinkInput]);

  const handleApplyBuiltDeepLink = useCallback(() => {
    if (deepLinkBuilderResult.error || !deepLinkBuilderResult.url) {
      setDeepLinkTone('error');
      setDeepLinkMessage(deepLinkBuilderResult.error || '当前构造结果无效。');
      return;
    }

    setDeepLinkInput(deepLinkBuilderResult.url);
    setDeepLinkTone('success');
    setDeepLinkMessage('已将构造结果写回上方调试输入框。');
  }, [deepLinkBuilderResult.error, deepLinkBuilderResult.url]);

  const handleLoadHistoryDeepLink = useCallback((record: DeepLinkRecord) => {
    setDeepLinkInput(record.url);
    setDeepLinkTone('neutral');
    setDeepLinkMessage('已将最近收到的链接回填到调试输入框。');
  }, []);

  const handleClearDeepLinkHistory = useCallback(() => {
    clearDeepLinkHistory();
    setDeepLinkTone('neutral');
    setDeepLinkMessage('最近收到的 Deep Link 记录已清空。');
  }, []);

  if (!tool) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.missingState}>
          <Text style={styles.missingTitle}>未找到对应工具</Text>
          <Pressable
            onPress={() => {
              navigation.goBack();
            }}
            style={styles.backAction}>
            <Text style={styles.backActionText}>返回首页</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <DetailHero tool={tool} />

        {tool.id === 'json' ? (
          <SectionCard
            title="JSON 工具"
            subtitle="适合快速校验接口返回、格式化日志片段或生成更易读的示例数据。">
            <TextInput
              multiline
              value={jsonInput}
              onChangeText={setJsonInput}
              placeholder="粘贴 JSON 文本"
              placeholderTextColor="#98A2B3"
              style={[styles.editor, styles.jsonEditor]}
              textAlignVertical="top"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.buttonRow}>
              <ActionButton label="格式化" onPress={handleFormatJson} />
              <ActionButton label="压缩" onPress={handleMinifyJson} />
              <ActionButton label="校验" onPress={handleValidateJson} />
            </View>
            <InlineNotice tone={jsonTone} text={jsonMessage} />
          </SectionCard>
        ) : null}

        {tool.id === 'timestamp' ? (
          <SectionCard
            title="时间戳转换"
            subtitle={`自动识别秒和毫秒时间戳，本地时区按 ${timezoneLabel} 展示。`}>
            <View style={styles.inputGroup}>
              <View style={styles.inputHeader}>
                <Text style={styles.inputLabel}>时间戳</Text>
                <Pressable onPress={handleResetTimestamp} style={styles.ghostButton}>
                  <Text style={styles.ghostButtonText}>现在</Text>
                </Pressable>
              </View>
              <TextInput
                value={timestampInput}
                onChangeText={setTimestampInput}
                placeholder="输入 10 位或 13 位时间戳"
                placeholderTextColor="#98A2B3"
                keyboardType="numbers-and-punctuation"
                style={styles.singleLineInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <ResultBlock
                result={timestampResult}
                emptyText="输入时间戳后显示转换结果。"
              />
            </View>

            <View style={[styles.inputGroup, styles.inputGroupGap]}>
              <Text style={styles.inputLabel}>日期时间</Text>
              <TextInput
                value={dateInput}
                onChangeText={setDateInput}
                placeholder="例如 2026-04-16 09:30:00"
                placeholderTextColor="#98A2B3"
                style={styles.singleLineInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <ResultBlock
                result={dateResult}
                emptyText="输入日期时间后显示秒级和毫秒级时间戳。"
              />
            </View>
          </SectionCard>
        ) : null}

        {tool.id === 'codec' ? (
          <SectionCard
            title="编码解码"
            subtitle="常用来处理接口签名串、URL 参数和调试时的 Base64 文本。">
            <TextInput
              multiline
              value={codecInput}
              onChangeText={setCodecInput}
              placeholder="输入待编码或解码的文本"
              placeholderTextColor="#98A2B3"
              style={[styles.editor, styles.codecEditor]}
              textAlignVertical="top"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.buttonGrid}>
              <ActionButton
                compact
                label="Base64 编码"
                onPress={() => {
                  handleCodec('base64Encode');
                }}
              />
              <ActionButton
                compact
                label="Base64 解码"
                onPress={() => {
                  handleCodec('base64Decode');
                }}
              />
              <ActionButton
                compact
                label="URL 编码"
                onPress={() => {
                  handleCodec('urlEncode');
                }}
              />
              <ActionButton
                compact
                label="URL 解码"
                onPress={() => {
                  handleCodec('urlDecode');
                }}
              />
            </View>
            <InlineNotice tone={codecTone} text={codecMessage} />
            <View style={styles.outputCard}>
              <Text style={styles.outputTitle}>输出结果</Text>
              <Text selectable style={styles.outputText}>
                {codecOutput || '这里会显示编码或解码后的结果。'}
              </Text>
            </View>
          </SectionCard>
        ) : null}

        {tool.id === 'uuid' ? (
          <SectionCard
            title="UUID 生成与校验"
            subtitle="支持批量生成随机 UUID，并对输入文本做标准格式检查。">
            <View style={styles.inputGroup}>
              <View style={styles.inputHeader}>
                <Text style={styles.inputLabel}>生成数量</Text>
                <Pressable onPress={handleGenerateUuid} style={styles.ghostButton}>
                  <Text style={styles.ghostButtonText}>生成</Text>
                </Pressable>
              </View>
              <TextInput
                value={uuidCountInput}
                onChangeText={setUuidCountInput}
                placeholder="输入 1 到 20"
                placeholderTextColor="#98A2B3"
                keyboardType="number-pad"
                style={styles.singleLineInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <InlineNotice tone={uuidTone} text={uuidMessage} />
              <View style={styles.outputCard}>
                <Text style={styles.outputTitle}>生成结果</Text>
                <Text selectable style={styles.outputText}>
                  {uuidOutput || '这里会显示生成出的 UUID 列表。'}
                </Text>
              </View>
            </View>

            <View style={[styles.inputGroup, styles.inputGroupGap]}>
              <Text style={styles.inputLabel}>UUID 校验</Text>
              <TextInput
                value={uuidValidationInput}
                onChangeText={setUuidValidationInput}
                placeholder="输入待校验的 UUID"
                placeholderTextColor="#98A2B3"
                style={styles.singleLineInput}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <View style={styles.buttonRow}>
                <ActionButton label="校验格式" onPress={handleValidateUuid} />
              </View>
              <InlineNotice tone={uuidValidationTone} text={uuidValidationMessage} />
            </View>

            <View style={[styles.inputGroup, styles.inputGroupGap]}>
              <View style={styles.inputHeader}>
                <Text style={styles.inputLabel}>本机 UUID</Text>
                <Pressable
                  onPress={handleLoadDeviceIdentity}
                  style={[
                    styles.ghostButton,
                    isLoadingDeviceIdentity && styles.ghostButtonDisabled,
                  ]}
                  disabled={isLoadingDeviceIdentity}>
                  <Text style={styles.ghostButtonText}>
                    {isLoadingDeviceIdentity ? '读取中' : '获取'}
                  </Text>
                </Pressable>
              </View>
              <InlineNotice tone={deviceIdentityTone} text={deviceIdentityMessage} />
              {deviceIdentity ? (
                <View style={styles.outputCard}>
                  <Text style={styles.outputTitle}>UUID</Text>
                  <Text selectable style={styles.outputText}>
                    {deviceIdentity.uuid}
                  </Text>
                  <Text style={[styles.outputTitle, styles.outputMetaSpacing]}>
                    来源
                  </Text>
                  <Text selectable style={styles.outputText}>
                    {getDeviceIdentitySourceLabel(deviceIdentity.source)}
                  </Text>
                  <Text style={[styles.outputTitle, styles.outputMetaSpacing]}>
                    原始标识
                  </Text>
                  <Text selectable style={styles.outputText}>
                    {deviceIdentity.rawId}
                  </Text>
                </View>
              ) : null}
            </View>
          </SectionCard>
        ) : null}

        {tool.id === 'jwt' ? (
          <SectionCard
            title="JWT 解析"
            subtitle="解析 Header 和 Payload，辅助查看过期时间、签发时间和常见声明字段。">
            <View style={styles.inputGroup}>
              <View style={styles.inputHeader}>
                <Text style={styles.inputLabel}>Token</Text>
                <Pressable onPress={handleLoadSampleJwt} style={styles.ghostButton}>
                  <Text style={styles.ghostButtonText}>示例</Text>
                </Pressable>
              </View>
              <TextInput
                multiline
                value={jwtInput}
                onChangeText={setJwtInput}
                placeholder="输入 JWT 文本"
                placeholderTextColor="#98A2B3"
                style={[styles.editor, styles.jwtEditor]}
                textAlignVertical="top"
                autoCapitalize="none"
                autoCorrect={false}
              />

              {jwtResult.error ? (
                <InlineNotice tone="error" text={jwtResult.error} />
              ) : jwtInput.trim() ? (
                <>
                  {jwtResult.rows.length > 0 ? (
                    <ResultBlock
                      result={{ rows: jwtResult.rows }}
                      emptyText="当前 JWT 中没有可展示的字段。"
                    />
                  ) : null}
                  <View style={styles.outputCard}>
                    <Text style={styles.outputTitle}>Header</Text>
                    <Text selectable style={[styles.outputText, styles.codeText]}>
                      {jwtResult.headerText || '无法解析 Header'}
                    </Text>
                  </View>
                  <View style={styles.outputCard}>
                    <Text style={styles.outputTitle}>Payload</Text>
                    <Text selectable style={[styles.outputText, styles.codeText]}>
                      {jwtResult.payloadText || '无法解析 Payload'}
                    </Text>
                  </View>
                  <View style={styles.outputCard}>
                    <Text style={styles.outputTitle}>Signature</Text>
                    <Text selectable style={styles.outputText}>
                      {jwtResult.signatureText || '(无签名段)'}
                    </Text>
                  </View>
                </>
              ) : (
                <InlineNotice tone="neutral" text="输入 JWT 后自动解析。" />
              )}
            </View>
          </SectionCard>
        ) : null}

        {tool.id === 'deeplink' ? (
          <>
            <SectionCard
              title="Deep Link 调试"
              subtitle="输入任意 scheme 或 https 链接，先解析结构，再检查能否唤起，最后直接触发打开。">
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>目标链接</Text>
                <TextInput
                  multiline
                  value={deepLinkInput}
                  onChangeText={setDeepLinkInput}
                  placeholder="输入要调试的 Deep Link"
                  placeholderTextColor="#98A2B3"
                  style={[styles.editor, styles.deepLinkEditor]}
                  textAlignVertical="top"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <View style={styles.buttonGrid}>
                  <ActionButton
                    compact
                    label="App Scheme 示例"
                    onPress={() => {
                      handleLoadDeepLinkSample(
                        SAMPLE_DEEP_LINK,
                        '已载入应用内 scheme 示例。当前工程默认注册了 awesomeproject://。',
                      );
                    }}
                  />
                  <ActionButton
                    compact
                    label="网页链接示例"
                    onPress={() => {
                      handleLoadDeepLinkSample(
                        SAMPLE_WEB_LINK,
                        '已载入 https 链接示例。可用来检查 universal link 结构。',
                      );
                    }}
                  />
                </View>
                <View style={styles.buttonRow}>
                  <ActionButton label="检测可打开" onPress={handleCheckDeepLink} />
                  <ActionButton label="尝试打开" onPress={handleOpenDeepLink} />
                </View>
                <InlineNotice tone={deepLinkTone} text={deepLinkMessage} />
                <ResultBlock
                  result={{
                    rows: deepLinkParseResult.rows,
                    error: deepLinkParseResult.error,
                  }}
                  emptyText="输入链接后会自动解析 Scheme、Host、Path 和 Fragment。"
                />
                {!deepLinkParseResult.error && deepLinkParseResult.rows.length > 0 ? (
                  <View style={styles.outputCard}>
                    <Text style={styles.outputTitle}>Query 参数</Text>
                    <Text selectable style={[styles.outputText, styles.codeText]}>
                      {deepLinkParseResult.queryParamsText}
                    </Text>
                  </View>
                ) : null}
              </View>
            </SectionCard>

            <SectionCard
              title="链接构造器"
              subtitle="输入 scheme、host、path 和 query JSON，快速拼一个可调试的 Deep Link。">
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Scheme</Text>
                <TextInput
                  value={deepLinkSchemeInput}
                  onChangeText={setDeepLinkSchemeInput}
                  placeholder="awesomeproject"
                  placeholderTextColor="#98A2B3"
                  style={styles.singleLineInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={[styles.inputGroup, styles.inputGroupGap]}>
                <Text style={styles.inputLabel}>Host</Text>
                <TextInput
                  value={deepLinkHostInput}
                  onChangeText={setDeepLinkHostInput}
                  placeholder="toolbox"
                  placeholderTextColor="#98A2B3"
                  style={styles.singleLineInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={[styles.inputGroup, styles.inputGroupGap]}>
                <Text style={styles.inputLabel}>Path</Text>
                <TextInput
                  value={deepLinkPathInput}
                  onChangeText={setDeepLinkPathInput}
                  placeholder="/open"
                  placeholderTextColor="#98A2B3"
                  style={styles.singleLineInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={[styles.inputGroup, styles.inputGroupGap]}>
                <Text style={styles.inputLabel}>Query 参数(JSON)</Text>
                <TextInput
                  multiline
                  value={deepLinkQueryInput}
                  onChangeText={setDeepLinkQueryInput}
                  placeholder='{"tool":"json"}'
                  placeholderTextColor="#98A2B3"
                  style={[styles.editor, styles.deepLinkQueryEditor]}
                  textAlignVertical="top"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={[styles.inputGroup, styles.inputGroupGap]}>
                <Text style={styles.inputLabel}>Fragment</Text>
                <TextInput
                  value={deepLinkFragmentInput}
                  onChangeText={setDeepLinkFragmentInput}
                  placeholder="可选，例如 section-1"
                  placeholderTextColor="#98A2B3"
                  style={styles.singleLineInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              {deepLinkBuilderResult.error ? (
                <InlineNotice tone="error" text={deepLinkBuilderResult.error} />
              ) : (
                <View style={styles.outputCard}>
                  <Text style={styles.outputTitle}>构造结果</Text>
                  <Text selectable style={[styles.outputText, styles.codeText]}>
                    {deepLinkBuilderResult.url || '-'}
                  </Text>
                </View>
              )}

              <View style={styles.buttonRow}>
                <ActionButton label="写回调试输入框" onPress={handleApplyBuiltDeepLink} />
              </View>
            </SectionCard>

            <SectionCard
              title="最近收到的链接"
              subtitle="这里会记录应用最近收到的 scheme 唤起。用于验证你刚才打开的链接是否真的进到了 App。">
              <View style={styles.inputHeader}>
                <Text style={styles.inputLabel}>历史记录</Text>
                <Pressable onPress={handleClearDeepLinkHistory} style={styles.ghostButton}>
                  <Text style={styles.ghostButtonText}>清空</Text>
                </Pressable>
              </View>
              {deepLinkHistory.length === 0 ? (
                <InlineNotice
                  tone="neutral"
                  text="还没有收到链接。你可以先用上面的 awesomeproject:// 示例进行一次唤起测试。"
                />
              ) : (
                <View style={styles.deepLinkHistoryList}>
                  {deepLinkHistory.map((record) => (
                    <Pressable
                      key={record.id}
                      onPress={() => {
                        handleLoadHistoryDeepLink(record);
                      }}
                      style={({ pressed }) => [
                        styles.deepLinkHistoryCard,
                        pressed && styles.deepLinkHistoryCardPressed,
                      ]}>
                      <View style={styles.deepLinkHistoryHeader}>
                        <Text style={styles.deepLinkHistoryMeta}>
                          {formatDeepLinkSourceLabel(record.source)} ·{' '}
                          {formatDateForDisplay(new Date(record.receivedAt))}
                        </Text>
                        <Text style={styles.deepLinkHistoryAction}>载入</Text>
                      </View>
                      <Text selectable numberOfLines={2} style={styles.deepLinkHistoryUrl}>
                        {record.url}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </SectionCard>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailHero({
  tool,
}: {
  tool: NonNullable<ReturnType<typeof getToolDefinition>>;
}): React.JSX.Element {
  return (
    <View style={styles.detailHero}>
      <View
        style={[
          styles.detailBadge,
          { backgroundColor: tool.accentSoft },
        ]}>
        <Text style={[styles.detailBadgeText, { color: tool.accentColor }]}>
          工具详情
        </Text>
      </View>
      <Text style={styles.detailTitle}>{tool.title}</Text>
      <Text style={styles.detailSubtitle}>{tool.description}</Text>
      <View style={styles.detailPointRow}>
        {tool.points.map((point) => (
          <View
            key={point}
            style={[
              styles.detailPointChip,
              { backgroundColor: tool.accentSoft },
            ]}>
            <Text style={[styles.detailPointText, { color: tool.accentColor }]}>
              {point}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

type SectionCardProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

function SectionCard({
  title,
  subtitle,
  children,
}: SectionCardProps): React.JSX.Element {
  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.sectionSubtitle}>{subtitle}</Text>
      <View style={styles.sectionContent}>{children}</View>
    </View>
  );
}

type ActionButtonProps = {
  label: string;
  onPress: () => void;
  compact?: boolean;
};

function ActionButton({
  label,
  onPress,
  compact = false,
}: ActionButtonProps): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        compact && styles.actionButtonCompact,
        pressed && styles.actionButtonPressed,
      ]}>
      <Text style={styles.actionButtonText}>{label}</Text>
    </Pressable>
  );
}

function InlineNotice({
  tone,
  text,
}: {
  tone: 'neutral' | 'success' | 'error';
  text: string;
}): React.JSX.Element {
  const noticeStyle =
    tone === 'success'
      ? styles.noticeSuccess
      : tone === 'error'
        ? styles.noticeError
        : styles.noticeNeutral;

  return (
    <View style={[styles.notice, noticeStyle]}>
      <Text style={styles.noticeText}>{text}</Text>
    </View>
  );
}

type ParsedResult = {
  error?: string;
  rows: Array<{ label: string; value: string }>;
};

type JwtParseResult = {
  error?: string;
  rows: Array<{ label: string; value: string }>;
  headerText?: string;
  payloadText?: string;
  signatureText?: string;
};

type DeepLinkParseResult = {
  error?: string;
  rows: Array<{ label: string; value: string }>;
  queryParamsText: string;
};

function ResultBlock({
  result,
  emptyText,
}: {
  result: ParsedResult;
  emptyText: string;
}): React.JSX.Element {
  if (result.error) {
    return <InlineNotice tone="error" text={result.error} />;
  }

  if (result.rows.length === 0) {
    return <InlineNotice tone="neutral" text={emptyText} />;
  }

  return (
    <View style={styles.resultCard}>
      {result.rows.map((row) => (
        <View key={row.label} style={styles.resultRow}>
          <Text style={styles.resultLabel}>{row.label}</Text>
          <Text selectable style={styles.resultValue}>
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

function parseTimestampInput(input: string): ParsedResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return { rows: [] };
  }

  if (!/^-?\d+$/.test(trimmed)) {
    return { rows: [], error: '时间戳只支持纯数字输入。' };
  }

  const rawValue = Number(trimmed);
  if (!Number.isFinite(rawValue)) {
    return { rows: [], error: '时间戳超出可解析范围。' };
  }

  const milliseconds = trimmed.length <= 10 ? rawValue * 1000 : rawValue;
  const date = new Date(milliseconds);

  if (Number.isNaN(date.getTime())) {
    return { rows: [], error: '无效时间戳。' };
  }

  return {
    rows: [
      { label: '秒级', value: String(Math.floor(milliseconds / 1000)) },
      { label: '毫秒级', value: String(milliseconds) },
      { label: 'ISO', value: date.toISOString() },
      { label: '本地时间', value: formatDateForDisplay(date) },
    ],
  };
}

function parseDateInput(input: string): ParsedResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return { rows: [] };
  }

  const normalized = normalizeDateText(trimmed);
  const date = new Date(normalized);

  if (Number.isNaN(date.getTime())) {
    return {
      rows: [],
      error: '无法解析当前日期，请使用 YYYY-MM-DD HH:mm:ss 或 ISO 格式。',
    };
  }

  return {
    rows: [
      { label: '秒级时间戳', value: String(Math.floor(date.getTime() / 1000)) },
      { label: '毫秒级时间戳', value: String(date.getTime()) },
      { label: 'ISO', value: date.toISOString() },
      { label: '本地时间', value: formatDateForDisplay(date) },
    ],
  };
}

function normalizeDateText(value: string): string {
  const withDash = value.replace(/\//g, '-');

  if (/^\d{4}-\d{2}-\d{2}$/.test(withDash)) {
    return `${withDash}T00:00:00`;
  }

  if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}$/.test(withDash)) {
    return withDash.replace(' ', 'T') + ':00';
  }

  if (/^\d{4}-\d{2}-\d{2}\s\d{2}:\d{2}:\d{2}$/.test(withDash)) {
    return withDash.replace(' ', 'T');
  }

  return withDash;
}

function formatDateForDisplay(date: Date): string {
  const datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
  const timePart = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(
    date.getSeconds(),
  )}`;

  return `${datePart} ${timePart}`;
}

function formatForDateInput(date: Date): string {
  return formatDateForDisplay(date);
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function getTimezoneLabel(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return zone || 'Local';
  } catch {
    return 'Local';
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return '操作失败，请检查输入后重试。';
}

function getCodecSuccessMessage(
  mode: 'base64Encode' | 'base64Decode' | 'urlEncode' | 'urlDecode',
): string {
  switch (mode) {
    case 'base64Encode':
      return 'Base64 编码完成。';
    case 'base64Decode':
      return 'Base64 解码完成。';
    case 'urlEncode':
      return 'URL 编码完成。';
    case 'urlDecode':
      return 'URL 解码完成。';
    default:
      return '处理完成。';
  }
}

function getDeviceIdentitySourceLabel(source: string): string {
  if (source === 'identifierForVendor') {
    return 'iOS identifierForVendor';
  }

  if (source === 'androidIdDerivedUuid') {
    return 'Android ANDROID_ID 派生 UUID';
  }

  return source;
}

function parseJwtInput(input: string): JwtParseResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return { rows: [] };
  }

  const segments = trimmed.split('.');
  if (segments.length < 2 || segments.length > 3) {
    return { rows: [], error: 'JWT 应该由 2 段或 3 段组成。' };
  }

  try {
    const headerString = base64UrlDecode(segments[0]);
    const payloadString = base64UrlDecode(segments[1]);
    const headerObject = JSON.parse(headerString) as Record<string, unknown>;
    const payloadObject = JSON.parse(payloadString) as Record<string, unknown>;

    const rows: Array<{ label: string; value: string }> = [];

    if (typeof headerObject.alg === 'string') {
      rows.push({ label: '算法', value: headerObject.alg });
    }
    if (typeof payloadObject.sub === 'string') {
      rows.push({ label: 'sub', value: payloadObject.sub });
    }
    if (Array.isArray(payloadObject.scope)) {
      rows.push({ label: 'scope', value: payloadObject.scope.join(', ') });
    }

    const issuedAt = asUnixTimestamp(payloadObject.iat);
    if (issuedAt !== null) {
      rows.push({ label: 'iat', value: formatUnixSeconds(issuedAt) });
    }

    const expiresAt = asUnixTimestamp(payloadObject.exp);
    if (expiresAt !== null) {
      rows.push({ label: 'exp', value: formatUnixSeconds(expiresAt) });
      rows.push({
        label: '过期状态',
        value:
          expiresAt * 1000 > Date.now()
            ? '有效'
            : '已过期',
      });
    }

    const notBefore = asUnixTimestamp(payloadObject.nbf);
    if (notBefore !== null) {
      rows.push({ label: 'nbf', value: formatUnixSeconds(notBefore) });
    }

    return {
      rows,
      headerText: JSON.stringify(headerObject, null, 2),
      payloadText: JSON.stringify(payloadObject, null, 2),
      signatureText: segments[2] ?? '(无签名段)',
    };
  } catch (error) {
    return {
      rows: [],
      error: getErrorMessage(error),
    };
  }
}

function parseDeepLinkInput(input: string): DeepLinkParseResult {
  const trimmed = input.trim();

  if (!trimmed) {
    return {
      rows: [],
      queryParamsText: '{}',
    };
  }

  try {
    const parsed = parseDeepLinkUrl(trimmed);
    const queryParams = parsed.queryParams;

    return {
      rows: [
        { label: 'Scheme', value: parsed.scheme || '-' },
        { label: 'Host', value: parsed.host || '-' },
        { label: 'Path', value: parsed.path || '/' },
        { label: 'Fragment', value: parsed.fragment || '-' },
        {
          label: 'Query 数量',
          value: String(Object.keys(queryParams).length),
        },
      ],
      queryParamsText: JSON.stringify(queryParams, null, 2),
    };
  } catch (error) {
    return {
      rows: [],
      queryParamsText: '{}',
      error: getErrorMessage(error),
    };
  }
}

function buildDeepLinkPreview(input: {
  scheme: string;
  host: string;
  path: string;
  queryParamsText: string;
  fragment: string;
}) {
  try {
    return {
      url: buildDeepLinkUrl(input),
      error: '',
    };
  } catch (error) {
    return {
      url: '',
      error: getErrorMessage(error),
    };
  }
}

function formatDeepLinkSourceLabel(source: DeepLinkRecord['source']): string {
  if (source === 'initial') {
    return '冷启动';
  }

  return '运行中';
}

function asUnixTimestamp(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  return null;
}

function formatUnixSeconds(seconds: number): string {
  return `${seconds} (${formatDateForDisplay(new Date(seconds * 1000))})`;
}

function createSampleJwt(): string {
  const now = Math.floor(Date.now() / 1000);
  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };
  const payload = {
    sub: 'developer-demo',
    role: 'admin',
    scope: ['tools:read', 'tools:write'],
    iat: now,
    exp: now + 24 * 60 * 60,
  };

  return `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload),
  )}.signature-demo`;
}

function base64UrlEncode(value: string): string {
  return base64Encode(value)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(new RegExp('=+$', 'g'), '');
}

function base64UrlDecode(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const paddingLength = (4 - (normalized.length % 4)) % 4;
  const padded = `${normalized}${'='.repeat(paddingLength)}`;

  return base64Decode(padded);
}

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function generateUuidList(count: number): string[] {
  return Array.from({ length: count }, () => generateUuidV4());
}

/* eslint-disable no-bitwise */
function generateUuidV4(): string {
  const bytes = getRandomBytes(16);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const segments = [
    bytesToHex(bytes.slice(0, 4)),
    bytesToHex(bytes.slice(4, 6)),
    bytesToHex(bytes.slice(6, 8)),
    bytesToHex(bytes.slice(8, 10)),
    bytesToHex(bytes.slice(10, 16)),
  ];

  return segments.join('-');
}

function getRandomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  const cryptoApi = (
    globalThis as typeof globalThis & {
      crypto?: { getRandomValues?: (array: Uint8Array) => Uint8Array };
    }
  ).crypto;

  if (cryptoApi?.getRandomValues) {
    return cryptoApi.getRandomValues(bytes);
  }

  for (let index = 0; index < length; index += 1) {
    bytes[index] = Math.floor(Math.random() * 256);
  }

  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (item) => item.toString(16).padStart(2, '0')).join(
    '',
  );
}

const BASE64_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function base64Encode(value: string): string {
  const bytes = utf8Encode(value);
  let output = '';

  for (let index = 0; index < bytes.length; index += 3) {
    const byte1 = bytes[index];
    const byte2 = bytes[index + 1];
    const byte3 = bytes[index + 2];

    const chunk = (byte1 << 16) | ((byte2 ?? 0) << 8) | (byte3 ?? 0);

    output += BASE64_ALPHABET[(chunk >> 18) & 63];
    output += BASE64_ALPHABET[(chunk >> 12) & 63];
    output += byte2 === undefined ? '=' : BASE64_ALPHABET[(chunk >> 6) & 63];
    output += byte3 === undefined ? '=' : BASE64_ALPHABET[chunk & 63];
  }

  return output;
}

function base64Decode(value: string): string {
  const sanitized = value.replace(/\s+/g, '');

  if (!sanitized) {
    return '';
  }

  if (sanitized.length % 4 !== 0 || /[^A-Za-z0-9+/=]/.test(sanitized)) {
    throw new Error('不是有效的 Base64 文本。');
  }

  const bytes: number[] = [];

  for (let index = 0; index < sanitized.length; index += 4) {
    const chunk = sanitized.slice(index, index + 4);
    const value1 = decodeBase64Char(chunk[0]);
    const value2 = decodeBase64Char(chunk[1]);
    const value3 = chunk[2] === '=' ? 0 : decodeBase64Char(chunk[2]);
    const value4 = chunk[3] === '=' ? 0 : decodeBase64Char(chunk[3]);

    const combined = (value1 << 18) | (value2 << 12) | (value3 << 6) | value4;

    bytes.push((combined >> 16) & 255);
    if (chunk[2] !== '=') {
      bytes.push((combined >> 8) & 255);
    }
    if (chunk[3] !== '=') {
      bytes.push(combined & 255);
    }
  }

  return utf8Decode(bytes);
}

function decodeBase64Char(char: string): number {
  const index = BASE64_ALPHABET.indexOf(char);
  if (index < 0) {
    throw new Error('不是有效的 Base64 文本。');
  }
  return index;
}

function utf8Encode(value: string): number[] {
  const bytes: number[] = [];

  for (const symbol of value) {
    const codePoint = symbol.codePointAt(0) ?? 0;

    if (codePoint <= 0x7f) {
      bytes.push(codePoint);
    } else if (codePoint <= 0x7ff) {
      bytes.push(0xc0 | (codePoint >> 6));
      bytes.push(0x80 | (codePoint & 0x3f));
    } else if (codePoint <= 0xffff) {
      bytes.push(0xe0 | (codePoint >> 12));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3f));
      bytes.push(0x80 | (codePoint & 0x3f));
    } else {
      bytes.push(0xf0 | (codePoint >> 18));
      bytes.push(0x80 | ((codePoint >> 12) & 0x3f));
      bytes.push(0x80 | ((codePoint >> 6) & 0x3f));
      bytes.push(0x80 | (codePoint & 0x3f));
    }
  }

  return bytes;
}

function utf8Decode(bytes: number[]): string {
  let output = '';

  for (let index = 0; index < bytes.length; ) {
    const firstByte = bytes[index];

    if (firstByte === undefined) {
      break;
    }

    if (firstByte < 0x80) {
      output += String.fromCodePoint(firstByte);
      index += 1;
      continue;
    }

    if ((firstByte & 0xe0) === 0xc0) {
      const secondByte = bytes[index + 1];
      ensureContinuationByte(secondByte);

      const codePoint = ((firstByte & 0x1f) << 6) | (secondByte & 0x3f);
      output += String.fromCodePoint(codePoint);
      index += 2;
      continue;
    }

    if ((firstByte & 0xf0) === 0xe0) {
      const secondByte = bytes[index + 1];
      const thirdByte = bytes[index + 2];
      ensureContinuationByte(secondByte);
      ensureContinuationByte(thirdByte);

      const codePoint =
        ((firstByte & 0x0f) << 12) |
        ((secondByte & 0x3f) << 6) |
        (thirdByte & 0x3f);
      output += String.fromCodePoint(codePoint);
      index += 3;
      continue;
    }

    if ((firstByte & 0xf8) === 0xf0) {
      const secondByte = bytes[index + 1];
      const thirdByte = bytes[index + 2];
      const fourthByte = bytes[index + 3];
      ensureContinuationByte(secondByte);
      ensureContinuationByte(thirdByte);
      ensureContinuationByte(fourthByte);

      const codePoint =
        ((firstByte & 0x07) << 18) |
        ((secondByte & 0x3f) << 12) |
        ((thirdByte & 0x3f) << 6) |
        (fourthByte & 0x3f);
      output += String.fromCodePoint(codePoint);
      index += 4;
      continue;
    }

    throw new Error('不是有效的 UTF-8 文本。');
  }

  return output;
}

function ensureContinuationByte(value: number | undefined) {
  if (value === undefined || (value & 0xc0) !== 0x80) {
    throw new Error('不是有效的 UTF-8 文本。');
  }
}
/* eslint-enable no-bitwise */

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F3F5F8',
  },
  screen: {
    flex: 1,
    backgroundColor: '#F3F5F8',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  missingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#F3F5F8',
  },
  missingTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  backAction: {
    marginTop: 16,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#111827',
  },
  backActionText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  detailHero: {
    borderRadius: 28,
    padding: 22,
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 2,
  },
  detailBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  detailTitle: {
    marginTop: 18,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: '#111827',
  },
  detailSubtitle: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 24,
    color: '#667085',
  },
  detailPointRow: {
    marginTop: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  detailPointChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  detailPointText: {
    fontSize: 13,
    fontWeight: '700',
  },
  sectionCard: {
    marginTop: 16,
    borderRadius: 24,
    padding: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#111827',
  },
  sectionSubtitle: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
    color: '#667085',
  },
  sectionContent: {
    marginTop: 18,
  },
  editor: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 14,
    lineHeight: 22,
    color: '#101828',
  },
  jsonEditor: {
    minHeight: 220,
  },
  codecEditor: {
    minHeight: 120,
  },
  jwtEditor: {
    minHeight: 140,
  },
  deepLinkEditor: {
    minHeight: 120,
  },
  deepLinkQueryEditor: {
    minHeight: 110,
  },
  buttonRow: {
    marginTop: 14,
    flexDirection: 'row',
    gap: 10,
  },
  buttonGrid: {
    marginTop: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: '#111827',
  },
  actionButtonCompact: {
    minWidth: '48%',
    flexGrow: 1,
    flexBasis: '48%',
  },
  actionButtonPressed: {
    opacity: 0.86,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  notice: {
    marginTop: 14,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  noticeNeutral: {
    backgroundColor: '#EEF2F6',
  },
  noticeSuccess: {
    backgroundColor: '#E7F6EC',
  },
  noticeError: {
    backgroundColor: '#FDECEC',
  },
  noticeText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#344054',
  },
  inputGroup: {
    marginTop: 2,
  },
  inputGroupGap: {
    marginTop: 18,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#344054',
  },
  ghostButton: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#EEF2FF',
  },
  ghostButtonDisabled: {
    opacity: 0.6,
  },
  ghostButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  singleLineInput: {
    marginTop: 10,
    minHeight: 48,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#101828',
  },
  resultCard: {
    marginTop: 12,
    borderRadius: 18,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#EAECF0',
    overflow: 'hidden',
  },
  resultRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EAECF0',
  },
  resultLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#667085',
  },
  resultValue: {
    marginTop: 6,
    fontSize: 14,
    lineHeight: 21,
    color: '#111827',
  },
  outputCard: {
    marginTop: 14,
    borderRadius: 18,
    padding: 14,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#EAECF0',
  },
  outputTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#667085',
  },
  outputText: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 22,
    color: '#101828',
  },
  outputMetaSpacing: {
    marginTop: 14,
  },
  deepLinkHistoryList: {
    marginTop: 14,
    gap: 12,
  },
  deepLinkHistoryCard: {
    borderRadius: 18,
    padding: 14,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#EAECF0',
  },
  deepLinkHistoryCardPressed: {
    opacity: 0.88,
  },
  deepLinkHistoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deepLinkHistoryMeta: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: '#667085',
  },
  deepLinkHistoryAction: {
    marginLeft: 12,
    fontSize: 13,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  deepLinkHistoryUrl: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 21,
    color: '#111827',
  },
  codeText: {
    fontFamily: 'Courier',
  },
});

export default DeveloperToolDetailScreen;
