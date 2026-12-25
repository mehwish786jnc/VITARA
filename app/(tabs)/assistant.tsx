import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAssistant, type UiMessage } from '../../src/state/assistantStore';
import {
  cancelListening,
  isSpeaking,
  speak,
  startListening,
  stopListening,
  stopSpeaking,
} from '../../src/voice/voiceService';
import { colors, font, radius, spacing } from '../../src/theme';

export default function AssistantScreen() {
  const { messages, sending, shareHealthContext, init, send, stop, reset, setShareHealthContext } =
    useAssistant();
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const listRef = useRef<FlatList<UiMessage>>(null);

  useEffect(() => {
    init();
    return () => {
      cancelListening();
      stopSpeaking();
    };
  }, [init]);

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const doSend = async (value: string) => {
    const v = value.trim();
    if (!v) return;
    setText('');
    await send(v);
    if (voiceMode) {
      // Speak the latest assistant reply.
      const latest = useAssistant.getState().messages.slice(-1)[0];
      if (latest?.role === 'assistant') speak(latest.content);
    }
  };

  const toggleMic = async () => {
    if (listening) {
      await stopListening();
      setListening(false);
      return;
    }
    stopSpeaking();
    setListening(true);
    await startListening({
      onPartial: (t) => setText(t),
      onFinal: (t) => {
        setText(t);
        setListening(false);
        doSend(t);
      },
      onError: () => setListening(false),
      onEnd: () => setListening(false),
    });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Assistant</Text>
          <Text style={styles.subtitle}>On-device · private · free</Text>
        </View>
        <Pressable onPress={reset} hitSlop={10}>
          <Text style={styles.newChat}>New chat</Text>
        </Pressable>
      </View>

      <View style={styles.toggleRow}>
        <View style={styles.toggleItem}>
          <Switch
            value={shareHealthContext}
            onValueChange={setShareHealthContext}
            trackColor={{ true: colors.accentDim, false: colors.border }}
            thumbColor={shareHealthContext ? colors.accent : colors.textFaint}
          />
          <Text style={styles.toggleLabel}>Use my health data</Text>
        </View>
        <View style={styles.toggleItem}>
          <Switch
            value={voiceMode}
            onValueChange={(v) => {
              setVoiceMode(v);
              if (!v) stopSpeaking();
            }}
            trackColor={{ true: colors.accentDim, false: colors.border }}
            thumbColor={voiceMode ? colors.accent : colors.textFaint}
          />
          <Text style={styles.toggleLabel}>Speak replies</Text>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <Bubble message={item} />}
        ListEmptyComponent={<EmptyState />}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputBar}>
          <Pressable
            style={[styles.micBtn, listening && styles.micBtnActive]}
            onPress={toggleMic}
            hitSlop={8}
          >
            <Text style={styles.micIcon}>{listening ? '■' : '🎤'}</Text>
          </Pressable>
          <TextInput
            style={styles.input}
            placeholder={listening ? 'Listening…' : 'Ask about your health…'}
            placeholderTextColor={colors.textFaint}
            value={text}
            onChangeText={setText}
            multiline
            onSubmitEditing={() => doSend(text)}
          />
          {sending ? (
            <Pressable style={styles.stopBtn} onPress={stop}>
              <Text style={styles.stopText}>Stop</Text>
            </Pressable>
          ) : (
            <Pressable
              style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
              onPress={() => doSend(text)}
              disabled={!text.trim()}
            >
              <Text style={styles.sendText}>Send</Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({ message }: { message: UiMessage }) {
  const isUser = message.role === 'user';
  return (
    <View style={[styles.bubbleRow, isUser ? styles.rowUser : styles.rowAssistant]}>
      <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAssistant]}>
        {message.content.length === 0 && message.streaming ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <Text style={[styles.bubbleText, isUser && { color: '#fff' }]}>{message.content}</Text>
        )}
        {!isUser && message.source === 'fallback' && (
          <Text style={styles.sourceBadge}>offline rule-based</Text>
        )}
      </View>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>Ask Vitara anything about your health</Text>
      <Text style={styles.emptyBody}>
        “How much water have I had today?” · “What's my weight trend?” · “Suggest a lighter dinner.”
      </Text>
      <Text style={styles.emptyHint}>
        No model downloaded yet? I'll still answer data questions in offline mode. Download a model
        in the Models tab for full conversation — it's free and runs on your device.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: { color: colors.text, fontSize: font.h2, fontWeight: '800' },
  subtitle: { color: colors.accent, fontSize: font.tiny },
  newChat: { color: colors.textDim, fontSize: font.small, fontWeight: '600' },
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  toggleItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  toggleLabel: { color: colors.textDim, fontSize: font.small },
  list: { padding: spacing.lg, gap: spacing.md, flexGrow: 1 },
  bubbleRow: { flexDirection: 'row' },
  rowUser: { justifyContent: 'flex-end' },
  rowAssistant: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '85%', borderRadius: radius.lg, padding: spacing.md },
  bubbleUser: { backgroundColor: colors.user, borderBottomRightRadius: 4 },
  bubbleAssistant: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bubbleText: { color: colors.text, fontSize: font.body, lineHeight: 21 },
  sourceBadge: { color: colors.warn, fontSize: font.tiny, marginTop: spacing.xs },
  empty: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md },
  emptyTitle: { color: colors.text, fontSize: font.h3, fontWeight: '700', textAlign: 'center' },
  emptyBody: { color: colors.textDim, fontSize: font.small, textAlign: 'center', lineHeight: 20 },
  emptyHint: { color: colors.textFaint, fontSize: font.tiny, textAlign: 'center', lineHeight: 17 },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  micBtn: {
    width: 42,
    height: 42,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  micBtnActive: { backgroundColor: colors.danger },
  micIcon: { fontSize: 18 },
  input: {
    flex: 1,
    maxHeight: 120,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendText: { color: '#06240F', fontWeight: '800' },
  stopBtn: {
    backgroundColor: colors.danger,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  stopText: { color: '#fff', fontWeight: '800' },
});
