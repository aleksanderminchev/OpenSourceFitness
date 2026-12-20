import { router, Stack, useLocalSearchParams } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button, Card, EmptyState, Field, List, ListRow, T, Tag } from '@/design/components';
import { space } from '@/design/tokens';
import { useDevice } from '@/db/DeviceProvider';
import { getExerciseUnit, getNote, saveNote, setArchived } from '@/db/store';
import { exerciseHistory, getSettings } from '@/db/workouts';
import { alternatives } from '@/logic/alternatives';
import { patternLabel } from '@/logic/categories';
import { chosenVideoFor, feelItFor } from '@/logic/guidance';
import { unitFor } from '@/logic/units';
import { videoFor } from '@/logic/video';
import { guideFor } from '@/workout/guide';

// The exercise page (SPEC 4.3, 4.5, 4.6): your numbers, how to do it, your notes, instructions, alternatives.
export default function ExercisePage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, byId, exercises, deviceId, now, refresh } = useDevice();
  const ex = byId(id);
  const [note, setNote] = useState(() => getNote(db, id));
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const guide = useMemo(() => {
    if (!ex) return null;
    const settings = getSettings(db);
    return guideFor(ex, exerciseHistory(db), exercises, settings, unitFor(settings, getExerciseUnit(db, ex.id)));
  }, [db, ex, exercises]);

  if (!ex) return <EmptyState title="Exercise not found" />;

  const feel = feelItFor(ex.id);
  const chosen = chosenVideoFor(ex.id);
  const video = videoFor({ name: ex.name, chosenUrl: chosen?.url }, note.pinnedVideoUrl);
  const alts = alternatives(ex, exercises);
  const save = () => {
    try {
      saveNote(db, ex.id, note, { deviceId, now: now() });
      setError(null);
      setSaved('Saved on this phone');
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const open = (target: string) => router.push({ pathname: '/exercise/[id]', params: { id: target } });

  return (
    <ScrollView contentContainerStyle={{ padding: space['4'], gap: space['4'], paddingBottom: space['6'] }}>
      <Stack.Screen options={{ title: ex.name }} />
      <View style={{ gap: space['1'] }}>
        <T variant="title">{ex.name}</T>
        <T variant="small" color="textMuted">
          {[ex.bodyPart, ex.resistance, patternLabel(ex.pattern), ex.custom ? (ex.archived ? 'yours, archived' : 'yours') : null].filter(Boolean).join(' · ')}
        </T>
      </View>

      {guide ? (
        <Card accessibilityLabel={guide.kind === 'averages' ? 'Your averages' : 'Suggested start'}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
            <T variant="bodyStrong" style={{ flex: 1 }}>{guide.kind === 'averages' ? 'Your averages' : 'Suggested start'}</T>
            {guide.kind === 'suggestion' ? <Tag kind={guide.quality} /> : null}
          </View>
          <T variant="rowNumber">{guide.line}</T>
          <T variant="small" color="textMuted">{guide.detail}</T>
        </Card>
      ) : null}

      <Button
        kind="primary"
        wide
        label={video.kind === 'search' ? 'Find a video on YouTube' : video.kind === 'pinned' ? 'Your video' : 'Watch how it is done'}
        onPress={() => openBrowserAsync(video.url).catch(() => {})}
      />
      {video.kind === 'chosen' && chosen ? <T variant="small" color="textMuted">{`${chosen.title} · ${chosen.channel}`}</T> : null}

      <Card accessibilityLabel="Feel it">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['2'] }}>
          <T variant="bodyStrong" style={{ flex: 1 }}>Feel it</T>
          {feel && !feel.reviewed ? <Tag kind="draft" /> : null}
        </View>
        {feel ? (
          <>
            <T>{feel.feelWhere}</T>
            {feel.cues.map((cue, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: space['2'] }}>
                <T color="textMuted">•</T>
                <T style={{ flex: 1 }}>{cue}</T>
              </View>
            ))}
            <T color="warning">Watch out: {feel.watchOut}</T>
          </>
        ) : (
          <T color="textMuted">No feel-it text for your own exercises yet. Use the note below.</T>
        )}
      </Card>

      <Card>
        <T variant="bodyStrong">Your notes</T>
        <Field label="Your video (YouTube link)" value={note.pinnedVideoUrl ?? ''} onChangeText={(t) => { setNote({ ...note, pinnedVideoUrl: t }); setSaved(null); }} autoCapitalize="none" keyboardType="url" placeholder="https://youtu.be/…" error={error} />
        <Field label="Note" value={note.note ?? ''} onChangeText={(t) => { setNote({ ...note, note: t }); setSaved(null); }} multiline placeholder="Seat height, grip, anything" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space['3'] }}>
          <Button label="Save" onPress={save} />
          {saved ? <T variant="small" color="done">{saved}</T> : null}
        </View>
      </Card>

      {ex.instructions?.length ? (
        <Card>
          <T variant="bodyStrong">How to do it</T>
          {ex.instructions.map((step, i) => (
            <T key={i}>{`${i + 1}. ${step}`}</T>
          ))}
        </Card>
      ) : null}

      <View style={{ gap: space['3'] }}>
        <T variant="bodyStrong">Same movement · {ex.resistance}</T>
        {alts.sameKind.length ? (
          <List>{alts.sameKind.map((a, i) => <ListRow key={a.id} title={a.name} line={`${a.bodyPart} · ${a.resistance}`} onPress={() => open(a.id)} last={i === alts.sameKind.length - 1} />)}</List>
        ) : <T color="textMuted">None in the catalogue.</T>}
        <T variant="bodyStrong">Same movement · other equipment</T>
        {alts.otherKind.length ? (
          <List>{alts.otherKind.map((a, i) => <ListRow key={a.id} title={a.name} line={`${a.bodyPart} · ${a.resistance}`} onPress={() => open(a.id)} last={i === alts.otherKind.length - 1} />)}</List>
        ) : <T color="textMuted">None in the catalogue.</T>}
      </View>

      {ex.custom ? (
        <View style={{ flexDirection: 'row', gap: space['2'] }}>
          <Button label="Edit" onPress={() => router.push({ pathname: '/exercise/edit', params: { id: ex.id } })} />
          <Button kind="danger" label={ex.archived ? 'Unarchive' : 'Archive'} onPress={() => { setArchived(db, ex.id, !ex.archived); refresh(); }} />
        </View>
      ) : null}
    </ScrollView>
  );
}
