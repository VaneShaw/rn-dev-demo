import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  DEFAULT_REPLAY_ENVIRONMENTS,
  DEFAULT_REQUEST_PRESETS,
  clearRequestHistory,
  exportCurlCommand,
  getRequestHistory,
  importCurlCommand,
  replayRequest,
  resolveReplayRequest,
  splitReplayUrlForEditor,
  subscribeRequestHistory,
  type CapturedRequestRecord,
  type ReplayEnvironment,
  type RequestPreset,
} from '../features/requestReplayTool';

const METHOD_OPTIONS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;
const EMPTY_HEADERS = '{}';
const EMPTY_MOCK_RESPONSE = `{
  "code": 0,
  "message": "mock success",
  "data": {}
}`;
const SAMPLE_CURL_COMMAND = `curl --request POST \\
  --url 'https://dev-api.example.com/api/v1/search?page=1&pageSize=20' \\
  --header 'Content-Type: application/json' \\
  --header 'Authorization: Bearer demo-token' \\
  --data '{"keyword":"codex","page":1,"pageSize":20}'`;

function RequestReplayScreen(): React.JSX.Element {
  const initialPreset = DEFAULT_REQUEST_PRESETS[0];
  const [history, setHistory] = useState(() => getRequestHistory());
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [presets, setPresets] = useState<RequestPreset[]>(DEFAULT_REQUEST_PRESETS);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(
    initialPreset?.id ?? null,
  );
  const [environments, setEnvironments] = useState<ReplayEnvironment[]>(
    DEFAULT_REPLAY_ENVIRONMENTS,
  );
  const [selectedEnvironmentId, setSelectedEnvironmentId] = useState(
    initialPreset?.environmentId ?? DEFAULT_REPLAY_ENVIRONMENTS[0]?.id ?? 'dev',
  );
  const [requestNameInput, setRequestNameInput] = useState(
    initialPreset?.name ?? '',
  );
  const [requestGroupInput, setRequestGroupInput] = useState(
    initialPreset?.group ?? 'Default',
  );
  const [method, setMethod] = useState<(typeof METHOD_OPTIONS)[number]>(
    METHOD_OPTIONS.includes(initialPreset?.method as (typeof METHOD_OPTIONS)[number])
      ? (initialPreset.method as (typeof METHOD_OPTIONS)[number])
      : 'GET',
  );
  const [pathInput, setPathInput] = useState(initialPreset?.path ?? '/');
  const [queryParamsInput, setQueryParamsInput] = useState(
    initialPreset?.queryParamsText ?? '{}',
  );
  const [headersInput, setHeadersInput] = useState(
    initialPreset?.headersText ?? EMPTY_HEADERS,
  );
  const [bodyInput, setBodyInput] = useState(initialPreset?.bodyText ?? '');
  const [useMockResponse, setUseMockResponse] = useState(
    initialPreset?.useMockResponse ?? false,
  );
  const [mockResponseInput, setMockResponseInput] = useState(
    initialPreset?.mockResponseText ?? EMPTY_MOCK_RESPONSE,
  );
  const [notice, setNotice] = useState(
    '当前页已经不是单纯的抓包重放，而是一个简化版接口调试平台：可以保存接口、切环境、直接发送、查看响应。',
  );
  const [noticeTone, setNoticeTone] = useState<'neutral' | 'success' | 'error'>(
    'neutral',
  );
  const [isReplaying, setIsReplaying] = useState(false);
  const [curlInput, setCurlInput] = useState(SAMPLE_CURL_COMMAND);
  const [curlTone, setCurlTone] = useState<'neutral' | 'success' | 'error'>(
    'neutral',
  );
  const [curlMessage, setCurlMessage] = useState(
    '支持把现成 cURL 直接导入编辑器，也可以把当前请求导出成可复现的命令。',
  );

  useEffect(() => {
    return subscribeRequestHistory(() => {
      setHistory(getRequestHistory());
    });
  }, []);

  const selectedEnvironment = useMemo(
    () =>
      environments.find((item) => item.id === selectedEnvironmentId) ??
      environments[0],
    [environments, selectedEnvironmentId],
  );

  const selectedRecord = useMemo(
    () => history.find((item) => item.id === selectedRecordId) ?? null,
    [history, selectedRecordId],
  );

  const responseRecord = useMemo(() => {
    if (selectedRecord) {
      return selectedRecord;
    }

    return history.find((item) => !item.pending) ?? null;
  }, [history, selectedRecord]);

  const selectedPreset = useMemo(
    () => presets.find((item) => item.id === selectedPresetId) ?? null,
    [presets, selectedPresetId],
  );
  const preview = useMemo(
    () =>
      buildResolvedPreview({
        baseUrl: selectedEnvironment?.baseUrl ?? '',
        variablesText: selectedEnvironment?.variablesText ?? '{}',
        method,
        path: pathInput,
        queryParamsText: queryParamsInput,
        headersText: headersInput,
        bodyText: bodyInput,
      }),
    [
      bodyInput,
      headersInput,
      method,
      pathInput,
      queryParamsInput,
      selectedEnvironment?.baseUrl,
      selectedEnvironment?.variablesText,
    ],
  );
  const curlExport = useMemo(
    () =>
      buildCurlExportPreview({
        baseUrl: selectedEnvironment?.baseUrl ?? '',
        variablesText: selectedEnvironment?.variablesText ?? '{}',
        method,
        path: pathInput,
        queryParamsText: queryParamsInput,
        headersText: headersInput,
        bodyText: bodyInput,
      }),
    [
      bodyInput,
      headersInput,
      method,
      pathInput,
      queryParamsInput,
      selectedEnvironment?.baseUrl,
      selectedEnvironment?.variablesText,
    ],
  );

  const updateSelectedEnvironmentBaseUrl = useCallback(
    (nextBaseUrl: string) => {
      setEnvironments((current) =>
        current.map((item) =>
          item.id === selectedEnvironmentId
            ? { ...item, baseUrl: nextBaseUrl }
            : item,
        ),
      );
    },
    [selectedEnvironmentId],
  );

  const updateSelectedEnvironmentVariables = useCallback(
    (nextVariablesText: string) => {
      setEnvironments((current) =>
        current.map((item) =>
          item.id === selectedEnvironmentId
            ? { ...item, variablesText: nextVariablesText }
            : item,
        ),
      );
    },
    [selectedEnvironmentId],
  );

  const loadPresetIntoEditor = useCallback((preset: RequestPreset) => {
    setSelectedPresetId(preset.id);
    setRequestNameInput(preset.name);
    setRequestGroupInput(preset.group);
    setSelectedEnvironmentId(preset.environmentId);
    setMethod(
      METHOD_OPTIONS.includes(preset.method as (typeof METHOD_OPTIONS)[number])
        ? (preset.method as (typeof METHOD_OPTIONS)[number])
        : 'GET',
    );
    setPathInput(preset.path);
    setQueryParamsInput(preset.queryParamsText);
    setHeadersInput(preset.headersText);
    setBodyInput(preset.bodyText);
    setUseMockResponse(preset.useMockResponse);
    setMockResponseInput(preset.mockResponseText || EMPTY_MOCK_RESPONSE);
    setSelectedRecordId(null);
    setNoticeTone('neutral');
    setNotice('已从接口集合载入请求，可以直接发送或继续编辑。');
  }, []);

  const handleCreateNewRequest = useCallback(() => {
    setSelectedPresetId(null);
    setRequestNameInput('');
    setRequestGroupInput('Custom');
    setMethod('GET');
    setPathInput('/');
    setQueryParamsInput('{}');
    setHeadersInput(EMPTY_HEADERS);
    setBodyInput('');
    setUseMockResponse(false);
    setMockResponseInput(EMPTY_MOCK_RESPONSE);
    setSelectedRecordId(null);
    setNoticeTone('neutral');
    setNotice('已创建一个空白请求。');
  }, []);

  const handleSavePreset = useCallback(() => {
    const name = requestNameInput.trim();
    const group = requestGroupInput.trim() || 'Default';

    if (!name) {
      setNoticeTone('error');
      setNotice('保存前请先填写请求名称。');
      return;
    }

    const nextPreset: RequestPreset = {
      id: selectedPresetId ?? createPresetId(),
      name,
      group,
      method,
      path: pathInput.trim() || '/',
      queryParamsText: queryParamsInput.trim() || '{}',
      headersText: headersInput.trim() || EMPTY_HEADERS,
      bodyText: bodyInput,
      environmentId: selectedEnvironmentId,
      useMockResponse,
      mockResponseText: mockResponseInput,
    };

    setPresets((current) => {
      const exists = current.some((item) => item.id === nextPreset.id);
      if (exists) {
        return current.map((item) =>
          item.id === nextPreset.id ? nextPreset : item,
        );
      }

      return [nextPreset, ...current];
    });

    setSelectedPresetId(nextPreset.id);
    setNoticeTone('success');
    setNotice(selectedPresetId ? '当前接口已更新。' : '当前接口已保存到集合。');
  }, [
    bodyInput,
    headersInput,
    method,
    mockResponseInput,
    pathInput,
    queryParamsInput,
    requestGroupInput,
    requestNameInput,
    selectedEnvironmentId,
    selectedPresetId,
    useMockResponse,
  ]);

  const handleDeletePreset = useCallback(() => {
    if (!selectedPreset) {
      setNoticeTone('error');
      setNotice('当前没有选中可删除的接口模板。');
      return;
    }

    setPresets((current) =>
      current.filter((item) => item.id !== selectedPreset.id),
    );
    handleCreateNewRequest();
    setNoticeTone('success');
    setNotice(`接口“${selectedPreset.name}”已从集合删除。`);
  }, [handleCreateNewRequest, selectedPreset]);

  const handleReplay = useCallback(async () => {
    if (!selectedEnvironment) {
      setNoticeTone('error');
      setNotice('未找到当前环境配置。');
      return;
    }

    setIsReplaying(true);
    try {
      await replayRequest({
        environmentId: selectedEnvironment.id,
        baseUrl: selectedEnvironment.baseUrl,
        variablesText: selectedEnvironment.variablesText,
        method,
        path: pathInput,
        queryParamsText: queryParamsInput,
        headersText: headersInput,
        bodyText: bodyInput,
        useMockResponse,
        mockResponseText: mockResponseInput,
      });
      const latestRecord = getRequestHistory()[0];
      setSelectedRecordId(latestRecord?.id ?? null);
      setNoticeTone('success');
      setNotice(
        useMockResponse
          ? '已写入一条 mock 响应记录，并切到最近响应视图。'
          : '请求已发送，最近响应区会展示本次返回结果。',
      );
    } catch (error) {
      setNoticeTone('error');
      setNotice(getErrorMessage(error));
    } finally {
      setIsReplaying(false);
    }
  }, [
    bodyInput,
    headersInput,
    method,
    mockResponseInput,
    pathInput,
    queryParamsInput,
    selectedEnvironment,
    useMockResponse,
  ]);

  const handleLoadRecord = useCallback(
    (record: CapturedRequestRecord) => {
      const currentBaseUrl = selectedEnvironment?.baseUrl.trim() ?? '';

      setSelectedRecordId(record.id);
      setSelectedPresetId(null);
      setRequestNameInput(buildRequestName(record));
      setRequestGroupInput('History');
      setMethod(
        METHOD_OPTIONS.includes(record.method as (typeof METHOD_OPTIONS)[number])
          ? (record.method as (typeof METHOD_OPTIONS)[number])
          : 'GET',
      );
      const splitResult = splitReplayUrlForEditor(record.url, currentBaseUrl);
      setPathInput(splitResult.path);
      setQueryParamsInput(splitResult.queryParamsText);
      setHeadersInput(toPrettyJson(record.headers));
      setBodyInput(record.requestBody);
      if (record.source === 'mock' && record.responseBody) {
        setUseMockResponse(true);
        setMockResponseInput(record.responseBody);
      } else {
        setUseMockResponse(false);
      }
      setNoticeTone('neutral');
      setNotice('已将历史请求载入编辑器，可以继续修改、保存到集合或再次发送。');
    },
    [selectedEnvironment],
  );

  const handleClearHistory = useCallback(() => {
    clearRequestHistory();
    setSelectedRecordId(null);
    setNoticeTone('neutral');
    setNotice('抓包历史已清空。');
  }, []);

  const handleImportCurl = useCallback(() => {
    try {
      const imported = importCurlCommand(
        curlInput,
        selectedEnvironment?.baseUrl ?? '',
      );
      setSelectedPresetId(null);
      setSelectedRecordId(null);
      setRequestNameInput(
        buildRequestNameFromPath(imported.method, imported.path || '/'),
      );
      setRequestGroupInput('Imported');
      setMethod(
        METHOD_OPTIONS.includes(imported.method as (typeof METHOD_OPTIONS)[number])
          ? (imported.method as (typeof METHOD_OPTIONS)[number])
          : 'GET',
      );
      setPathInput(imported.path || '/');
      setQueryParamsInput(imported.queryParamsText);
      setHeadersInput(imported.headersText);
      setBodyInput(imported.bodyText);
      setUseMockResponse(false);
      setMockResponseInput(EMPTY_MOCK_RESPONSE);
      setNoticeTone('neutral');
      setNotice('已从 cURL 导入请求，可以继续调整、发送或保存到接口集合。');
      setCurlTone('success');
      setCurlMessage('cURL 已成功载入到当前编辑器。');
    } catch (error) {
      setCurlTone('error');
      setCurlMessage(getErrorMessage(error));
    }
  }, [curlInput, selectedEnvironment?.baseUrl]);

  const handleLoadCurlFromCurrent = useCallback(() => {
    if (curlExport.error) {
      setCurlTone('error');
      setCurlMessage(curlExport.error);
      return;
    }

    setCurlInput(curlExport.text);
    setCurlTone('success');
    setCurlMessage('已把当前请求导出成 cURL，并写回上方输入框。');
  }, [curlExport.error, curlExport.text]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>API Desk</Text>
          </View>
          <Text style={styles.heroTitle}>接口调试平台</Text>
          <Text style={styles.heroSubtitle}>
            这一版已经从“抓包重放器”演进成简化版 Postman：可以保存接口集合、切换环境、
            直接编辑请求并查看响应，同时保留应用内抓包历史辅助联调。
          </Text>
          <View style={styles.heroChipRow}>
            <HeroChip label="接口集合" />
            <HeroChip label="环境切换" />
            <HeroChip label="直接发送" />
            <HeroChip label="抓包辅助" />
          </View>
        </View>

        <SectionCard
          title="接口集合"
          subtitle="把常用请求保存成模板，下次打开后直接加载，不用每次从头拼。">
          <Text style={styles.inputLabel}>请求名称</Text>
          <TextInput
            value={requestNameInput}
            onChangeText={setRequestNameInput}
            placeholder="例如：用户登录"
            placeholderTextColor="#98A2B3"
            style={styles.singleLineInput}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.inputLabel}>请求分组</Text>
          <TextInput
            value={requestGroupInput}
            onChangeText={setRequestGroupInput}
            placeholder="例如：Auth"
            placeholderTextColor="#98A2B3"
            style={styles.singleLineInput}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.buttonRow}>
            <ActionButton label="新建请求" onPress={handleCreateNewRequest} tone="secondary" />
            <ActionButton
              label={selectedPreset ? '更新请求' : '保存请求'}
              onPress={handleSavePreset}
            />
            <ActionButton label="删除模板" onPress={handleDeletePreset} tone="secondary" />
          </View>

          <View style={styles.presetList}>
            {presets.map((preset) => (
              <PresetCard
                key={preset.id}
                preset={preset}
                selected={preset.id === selectedPresetId}
                onPress={() => {
                  loadPresetIntoEditor(preset);
                }}
              />
            ))}
          </View>
        </SectionCard>

        <SectionCard
          title="cURL 导入 / 导出"
          subtitle="把后端给的 curl 直接导入编辑器，或者把当前请求导出成可复现的命令。">
          <TextInput
            multiline
            value={curlInput}
            onChangeText={setCurlInput}
            placeholder="粘贴 cURL 命令"
            placeholderTextColor="#98A2B3"
            style={[styles.editor, styles.curlEditor]}
            textAlignVertical="top"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.buttonRow}>
            <ActionButton label="导入 cURL" onPress={handleImportCurl} />
            <ActionButton
              label="导出到上方"
              onPress={handleLoadCurlFromCurrent}
              tone="secondary"
            />
          </View>

          <InlineNotice tone={curlTone} text={curlMessage} />

          {curlExport.error ? (
            <InlineNotice tone="error" text={curlExport.error} />
          ) : (
            <OutputBlock title="当前请求导出" text={curlExport.text} />
          )}
        </SectionCard>

        <SectionCard
          title="环境与请求"
          subtitle="先选环境，再编辑方法、路径、Headers、Body 和 Mock 响应模式。">
          <View style={styles.segmentRow}>
            {environments.map((environment) => {
              const active = environment.id === selectedEnvironmentId;

              return (
                <Pressable
                  key={environment.id}
                  onPress={() => {
                    setSelectedEnvironmentId(environment.id);
                  }}
                  style={[
                    styles.segmentButton,
                    active && styles.segmentButtonActive,
                  ]}>
                  <Text
                    style={[
                      styles.segmentButtonText,
                      active && styles.segmentButtonTextActive,
                    ]}>
                    {environment.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>当前 Base URL</Text>
          <TextInput
            value={selectedEnvironment?.baseUrl ?? ''}
            onChangeText={updateSelectedEnvironmentBaseUrl}
            placeholder="输入当前环境的域名"
            placeholderTextColor="#98A2B3"
            style={styles.singleLineInput}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.inputLabel}>环境变量(JSON)</Text>
          <TextInput
            multiline
            value={selectedEnvironment?.variablesText ?? '{}'}
            onChangeText={updateSelectedEnvironmentVariables}
            placeholder='{"token":"demo-token","userId":"42"}'
            placeholderTextColor="#98A2B3"
            style={[styles.editor, styles.headersEditor]}
            textAlignVertical="top"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.segmentRow}>
            {METHOD_OPTIONS.map((item) => {
              const active = item === method;
              return (
                <Pressable
                  key={item}
                  onPress={() => {
                    setMethod(item);
                  }}
                  style={[
                    styles.methodButton,
                    active && styles.methodButtonActive,
                  ]}>
                  <Text
                    style={[
                      styles.methodButtonText,
                      active && styles.methodButtonTextActive,
                    ]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>路径或完整 URL</Text>
          <TextInput
            value={pathInput}
            onChangeText={setPathInput}
            placeholder="/api/v1/search"
            placeholderTextColor="#98A2B3"
            style={styles.singleLineInput}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.inputLabel}>Query 参数(JSON)</Text>
          <TextInput
            multiline
            value={queryParamsInput}
            onChangeText={setQueryParamsInput}
            placeholder='{"page":1,"pageSize":20}'
            placeholderTextColor="#98A2B3"
            style={[styles.editor, styles.queryEditor]}
            textAlignVertical="top"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.inputLabel}>Headers(JSON)</Text>
          <TextInput
            multiline
            value={headersInput}
            onChangeText={setHeadersInput}
            placeholder='{"Content-Type":"application/json"}'
            placeholderTextColor="#98A2B3"
            style={[styles.editor, styles.headersEditor]}
            textAlignVertical="top"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.inputLabel}>Body</Text>
          <TextInput
            multiline
            value={bodyInput}
            onChangeText={setBodyInput}
            placeholder="输入请求体"
            placeholderTextColor="#98A2B3"
            style={[styles.editor, styles.bodyEditor]}
            textAlignVertical="top"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.toggleRow}>
            <Text style={styles.inputLabel}>响应模式</Text>
            <View style={styles.inlineToggleGroup}>
              <Pressable
                onPress={() => {
                  setUseMockResponse(false);
                }}
                style={[
                  styles.inlineToggleButton,
                  !useMockResponse && styles.inlineToggleButtonActive,
                ]}>
                <Text
                  style={[
                    styles.inlineToggleText,
                    !useMockResponse && styles.inlineToggleTextActive,
                  ]}>
                  真实请求
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setUseMockResponse(true);
                }}
                style={[
                  styles.inlineToggleButton,
                  useMockResponse && styles.inlineToggleButtonActive,
                ]}>
                <Text
                  style={[
                    styles.inlineToggleText,
                    useMockResponse && styles.inlineToggleTextActive,
                  ]}>
                  Mock 响应
                </Text>
              </Pressable>
            </View>
          </View>

          {useMockResponse ? (
            <>
              <Text style={styles.inputLabel}>Mock 响应内容</Text>
              <TextInput
                multiline
                value={mockResponseInput}
                onChangeText={setMockResponseInput}
                placeholder="输入要回放的 mock 数据"
                placeholderTextColor="#98A2B3"
                style={[styles.editor, styles.bodyEditor]}
                textAlignVertical="top"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </>
          ) : null}

          <View style={styles.buttonRow}>
            <ActionButton
              label={isReplaying ? '发送中...' : '发送请求'}
              onPress={handleReplay}
              disabled={isReplaying}
            />
            <ActionButton
              label="清空历史"
              onPress={handleClearHistory}
              tone="secondary"
            />
          </View>

          <InlineNotice tone={noticeTone} text={notice} />
        </SectionCard>

        <SectionCard
          title="请求预览"
          subtitle="这里展示变量替换后的真实 URL、Headers 和 Body，发送前可以先确认结果是否符合预期。">
          {preview.error ? (
            <InlineNotice tone="error" text={preview.error} />
          ) : (
            <>
              <ResultRow
                label="最终 URL"
                value={`${method} ${preview.url || '-'}`}
              />
              <OutputBlock
                title="最终 Headers"
                text={preview.headersText || '{}'}
              />
              <OutputBlock
                title="最终 Body"
                text={preview.bodyText || '-'}
              />
            </>
          )}
        </SectionCard>

        <SectionCard
          title="最近响应"
          subtitle="把最近一次请求结果单独提出来，方便像 Postman 一样查看状态、响应头和返回体。">
          {responseRecord ? (
            <>
              <ResultRow
                label="状态"
                value={formatRecordStatus(responseRecord)}
              />
              <ResultRow
                label="请求"
                value={`${responseRecord.method} ${responseRecord.url}`}
              />
              <ResultRow
                label="来源"
                value={formatSourceLabel(responseRecord.source)}
              />
              <ResultRow
                label="耗时"
                value={
                  responseRecord.durationMs !== undefined
                    ? `${responseRecord.durationMs} ms`
                    : '进行中'
                }
              />
              <OutputBlock
                title="响应头"
                text={formatJsonBlock(responseRecord.responseHeaders)}
              />
              <OutputBlock
                title="响应体"
                text={formatJsonBlock(responseRecord.responseBody)}
              />
            </>
          ) : (
            <Text style={styles.emptyText}>
              还没有可展示的响应。发送一次请求后，这里会直接显示最近结果。
            </Text>
          )}
        </SectionCard>

        <SectionCard
          title="抓包历史"
          subtitle="这里仍然保留应用内 fetch 请求历史。它现在是接口调试平台的辅助区，而不是主入口。">
          {history.length === 0 ? (
            <Text style={styles.emptyText}>
              还没有请求记录。你可以先发送一次请求，或者等应用里其他 fetch
              请求触发后再回来查看。
            </Text>
          ) : (
            <View style={styles.historyList}>
              {history.map((record) => (
                <RequestCard
                  key={record.id}
                  record={record}
                  selected={record.id === selectedRecordId}
                  onPress={() => {
                    handleLoadRecord(record);
                  }}
                />
              ))}
            </View>
          )}
        </SectionCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function HeroChip({ label }: { label: string }): React.JSX.Element {
  return (
    <View style={styles.heroChip}>
      <Text style={styles.heroChipText}>{label}</Text>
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

function ActionButton({
  label,
  onPress,
  disabled = false,
  tone = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'secondary';
}): React.JSX.Element {
  const secondary = tone === 'secondary';

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionButton,
        secondary && styles.actionButtonSecondary,
        disabled && styles.actionButtonDisabled,
        pressed && !disabled && styles.actionButtonPressed,
      ]}>
      <Text
        style={[
          styles.actionButtonText,
          secondary && styles.actionButtonTextSecondary,
        ]}>
        {label}
      </Text>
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

function PresetCard({
  preset,
  selected,
  onPress,
}: {
  preset: RequestPreset;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.presetCard,
        selected && styles.presetCardSelected,
      ]}>
      <View style={styles.presetCardHeader}>
        <View style={styles.presetMetaRow}>
          <Text style={styles.presetGroupTag}>{preset.group}</Text>
          <Text style={[styles.methodTag, getMethodTagStyle(preset.method)]}>
            {preset.method}
          </Text>
        </View>
        <Text style={styles.presetAction}>加载</Text>
      </View>
      <Text style={styles.presetTitle}>{preset.name}</Text>
      <Text numberOfLines={1} style={styles.presetPath}>
        {preset.path}
      </Text>
      <Text numberOfLines={2} style={styles.presetMetaText}>
        环境: {preset.environmentId} / {preset.useMockResponse ? 'Mock' : '真实请求'}
      </Text>
    </Pressable>
  );
}

function RequestCard({
  record,
  selected,
  onPress,
}: {
  record: CapturedRequestRecord;
  selected: boolean;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.requestCard,
        selected && styles.requestCardSelected,
      ]}>
      <View style={styles.requestCardHeader}>
        <View style={styles.requestMetaRow}>
          <Text style={[styles.methodTag, getMethodTagStyle(record.method)]}>
            {record.method}
          </Text>
          <Text style={[styles.sourceTag, getSourceTagStyle(record.source)]}>
            {formatSourceLabel(record.source)}
          </Text>
        </View>
        <Text style={styles.requestStatusText}>{formatRecordStatus(record)}</Text>
      </View>
      <Text numberOfLines={1} style={styles.requestUrl}>
        {record.url}
      </Text>
      <Text numberOfLines={2} style={styles.requestPreview}>
        {record.responseBody || record.error || record.requestBody || '无响应内容'}
      </Text>
      <View style={styles.requestCardFooter}>
        <Text style={styles.requestFooterText}>{formatTime(record.startedAt)}</Text>
        <Text style={styles.requestFooterText}>
          {record.durationMs !== undefined ? `${record.durationMs} ms` : '进行中'}
        </Text>
      </View>
    </Pressable>
  );
}

function ResultRow({
  label,
  value,
}: {
  label: string;
  value: string;
}): React.JSX.Element {
  return (
    <View style={styles.resultRow}>
      <Text style={styles.resultLabel}>{label}</Text>
      <Text selectable style={styles.resultValue}>
        {value}
      </Text>
    </View>
  );
}

function OutputBlock({
  title,
  text,
}: {
  title: string;
  text: string;
}): React.JSX.Element {
  return (
    <View style={styles.outputCard}>
      <Text style={styles.outputTitle}>{title}</Text>
      <Text selectable style={styles.outputText}>
        {text}
      </Text>
    </View>
  );
}

function formatRecordStatus(record: CapturedRequestRecord) {
  if (record.pending) {
    return '进行中';
  }

  if (record.error) {
    return `失败: ${record.error}`;
  }

  if (record.status !== undefined) {
    return `${record.status}`;
  }

  return '已完成';
}

function formatSourceLabel(source: CapturedRequestRecord['source']) {
  if (source === 'captured') {
    return '抓取';
  }

  if (source === 'replay') {
    return '重放';
  }

  return 'Mock';
}

function getMethodTagStyle(method: string) {
  if (method === 'GET') {
    return styles.methodTagGet;
  }
  if (method === 'POST') {
    return styles.methodTagPost;
  }
  if (method === 'DELETE') {
    return styles.methodTagDelete;
  }
  return styles.methodTagOther;
}

function getSourceTagStyle(source: CapturedRequestRecord['source']) {
  if (source === 'captured') {
    return styles.sourceTagCaptured;
  }
  if (source === 'replay') {
    return styles.sourceTagReplay;
  }
  return styles.sourceTagMock;
}

function formatTime(value: string) {
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, '0')}:${String(
    date.getMinutes(),
  ).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
}

function toPrettyJson(value: Record<string, string>) {
  return JSON.stringify(value, null, 2);
}

function buildRequestName(record: CapturedRequestRecord) {
  return buildRequestNameFromPath(record.method, record.path || record.url);
}

function buildRequestNameFromPath(method: string, pathOrUrl: string) {
  const trimmed = pathOrUrl.split('?')[0];
  const segments = trimmed.split('/').filter(Boolean);
  const lastSegment = segments[segments.length - 1];

  return lastSegment ? `${method} ${lastSegment}` : `${method} request`;
}

function formatJsonBlock(value: unknown) {
  if (value === undefined || value === null || value === '') {
    return '-';
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return '-';
    }

    try {
      return JSON.stringify(JSON.parse(trimmed), null, 2);
    } catch {
      return value;
    }
  }

  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function buildResolvedPreview(input: {
  baseUrl: string;
  variablesText: string;
  method: string;
  path: string;
  queryParamsText: string;
  headersText: string;
  bodyText: string;
}) {
  try {
    const resolved = resolveReplayRequest(input);
    return {
      url: resolved.url,
      headersText: JSON.stringify(resolved.headers, null, 2),
      bodyText: resolved.bodyText,
      error: '',
    };
  } catch (error) {
    return {
      url: '',
      headersText: '',
      bodyText: '',
      error: getErrorMessage(error),
    };
  }
}

function buildCurlExportPreview(input: {
  baseUrl: string;
  variablesText: string;
  method: string;
  path: string;
  queryParamsText: string;
  headersText: string;
  bodyText: string;
}) {
  try {
    return {
      text: exportCurlCommand(input),
      error: '',
    };
  } catch (error) {
    return {
      text: '',
      error: getErrorMessage(error),
    };
  }
}

function createPresetId() {
  return `preset_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return '请求执行失败。';
}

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
  hero: {
    borderRadius: 28,
    padding: 22,
    backgroundColor: '#0F172A',
  },
  heroBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  heroTitle: {
    marginTop: 16,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  heroSubtitle: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 24,
    color: '#CBD5E1',
  },
  heroChipRow: {
    marginTop: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  heroChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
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
  inputLabel: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: '700',
    color: '#344054',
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
  editor: {
    marginTop: 10,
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
  headersEditor: {
    minHeight: 120,
  },
  curlEditor: {
    minHeight: 160,
  },
  queryEditor: {
    minHeight: 92,
  },
  bodyEditor: {
    minHeight: 140,
  },
  segmentRow: {
    marginTop: 4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  segmentButton: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    backgroundColor: '#EEF2F6',
  },
  segmentButtonActive: {
    backgroundColor: '#111827',
  },
  segmentButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475467',
  },
  segmentButtonTextActive: {
    color: '#FFFFFF',
  },
  methodButton: {
    marginTop: 16,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#EEF2F6',
  },
  methodButtonActive: {
    backgroundColor: '#111827',
  },
  methodButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#344054',
  },
  methodButtonTextActive: {
    color: '#FFFFFF',
  },
  toggleRow: {
    marginTop: 16,
  },
  inlineToggleGroup: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 10,
  },
  inlineToggleButton: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#EEF2F6',
  },
  inlineToggleButtonActive: {
    backgroundColor: '#111827',
  },
  inlineToggleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475467',
  },
  inlineToggleTextActive: {
    color: '#FFFFFF',
  },
  buttonRow: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    backgroundColor: '#111827',
  },
  actionButtonSecondary: {
    backgroundColor: '#EEF2F6',
  },
  actionButtonDisabled: {
    opacity: 0.55,
  },
  actionButtonPressed: {
    opacity: 0.86,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  actionButtonTextSecondary: {
    color: '#344054',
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
  presetList: {
    marginTop: 16,
    gap: 12,
  },
  presetCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#EAECF0',
  },
  presetCardSelected: {
    borderColor: '#111827',
    backgroundColor: '#F3F4F6',
  },
  presetCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  presetMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  presetGroupTag: {
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: '#E0F2FE',
    color: '#0369A1',
  },
  presetAction: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  presetTitle: {
    marginTop: 12,
    fontSize: 17,
    fontWeight: '800',
    color: '#111827',
  },
  presetPath: {
    marginTop: 8,
    fontSize: 13,
    color: '#344054',
  },
  presetMetaText: {
    marginTop: 8,
    fontSize: 12,
    color: '#667085',
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 22,
    color: '#98A2B3',
  },
  historyList: {
    gap: 12,
  },
  requestCard: {
    borderRadius: 18,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#EAECF0',
  },
  requestCardSelected: {
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
  },
  requestCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  requestMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  methodTag: {
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '700',
  },
  methodTagGet: {
    backgroundColor: '#DBEAFE',
    color: '#1D4ED8',
  },
  methodTagPost: {
    backgroundColor: '#DCFCE7',
    color: '#15803D',
  },
  methodTagDelete: {
    backgroundColor: '#FEE2E2',
    color: '#DC2626',
  },
  methodTagOther: {
    backgroundColor: '#EDE9FE',
    color: '#7C3AED',
  },
  sourceTag: {
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '700',
  },
  sourceTagCaptured: {
    backgroundColor: '#E5E7EB',
    color: '#374151',
  },
  sourceTagReplay: {
    backgroundColor: '#FEF3C7',
    color: '#B45309',
  },
  sourceTagMock: {
    backgroundColor: '#FCE7F3',
    color: '#BE185D',
  },
  requestStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#667085',
  },
  requestUrl: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  requestPreview: {
    marginTop: 10,
    fontSize: 13,
    lineHeight: 20,
    color: '#667085',
  },
  requestCardFooter: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  requestFooterText: {
    fontSize: 12,
    color: '#98A2B3',
  },
  resultRow: {
    paddingVertical: 10,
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
    lineHeight: 22,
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
    fontSize: 13,
    lineHeight: 20,
    color: '#101828',
  },
});

export default RequestReplayScreen;
