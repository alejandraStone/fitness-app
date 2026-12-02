import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from "react-native";

import { validateRoutineName, type Routine } from "../../../domain/routines";
import { routineToFormValues } from "../../../features/routine-management/routine-form-values";
import { useRoutineServices } from "../../../providers/RoutineServicesProvider";
import { AppTextInput } from "../../../shared/ui/AppTextInput";
import { EmptyState } from "../../../shared/ui/EmptyState";
import { ErrorBanner } from "../../../shared/ui/ErrorBanner";
import { ErrorState } from "../../../shared/ui/ErrorState";
import { LoadingState } from "../../../shared/ui/LoadingState";
import { Screen } from "../../../shared/ui/Screen";
import { SheetHeaderAction } from "../../../shared/ui/SheetHeaderAction";
import { spacing } from "../../../shared/ui/theme";

type LoadStatus = "loading" | "ready" | "notFound" | "error";

/** Edits only the name of an existing routine. */
export default function EditRoutineNameScreen() {
  const router = useRouter();
  const services = useRoutineServices();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [status, setStatus] = useState<LoadStatus>(
    id === undefined ? "notFound" : "loading",
  );
  const [reloadToken, setReloadToken] = useState(0);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id === undefined) {
      return;
    }

    let active = true;

    services
      .getRoutine(id)
      .then((loaded) => {
        if (!active) {
          return;
        }

        if (loaded === null) {
          setStatus("notFound");
        } else {
          setRoutine(loaded);
          setName(loaded.name);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (active) {
          setStatus("error");
        }
      });

    return () => {
      active = false;
    };
  }, [id, reloadToken, services]);

  const handleSave = useCallback(async () => {
    if (id === undefined || routine === null || saving) {
      return;
    }

    Keyboard.dismiss();
    setFormError(null);
    const nameValidation = validateRoutineName(name);
    if (!nameValidation.ok) {
      setNameError(
        nameValidation.errors[0]?.message ??
          "El nombre de la rutina es obligatorio.",
      );
      return;
    }

    setNameError(null);
    setSaving(true);
    try {
      const result = await services.updateRoutine(id, {
        name: nameValidation.value,
        exercises: routineToFormValues(routine).exercises,
      });

      if (!result.ok) {
        const nameFailure = result.errors.find(
          (error) => error.field === "name",
        );
        if (nameFailure !== undefined) {
          setNameError(nameFailure.message);
        } else {
          setFormError(
            result.errors.map((error) => `• ${error.message}`).join("\n"),
          );
        }
        return;
      }

      router.back();
    } catch {
      setFormError("No se pudo actualizar el nombre. Inténtalo de nuevo.");
    } finally {
      setSaving(false);
    }
  }, [id, name, routine, router, saving, services]);

  const canSave = routine !== null && !saving;

  if (status === "loading") {
    return (
      <Screen>
        <LoadingState message="Cargando rutina…" />
      </Screen>
    );
  }

  if (status === "notFound") {
    return (
      <Screen>
        <EmptyState
          actionLabel="Volver a rutinas"
          message="Esta rutina ya no existe."
          onAction={() => router.dismissTo("/routines")}
          title="Rutina no encontrada"
        />
      </Screen>
    );
  }

  if (status === "error" || routine === null) {
    return (
      <Screen>
        <ErrorState
          message="No se pudo cargar la rutina."
          onRetry={() => {
            setStatus("loading");
            setReloadToken((current) => current + 1);
          }}
        />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <SheetHeaderAction
              disabled={!canSave}
              label="Guardar"
              loading={saving}
              onPress={() => {
                void handleSave();
              }}
              primary
            />
          ),
        }}
      />
      <Screen>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {formError !== null ? <ErrorBanner message={formError} /> : null}

            <AppTextInput
              editable={!saving}
              error={nameError ?? undefined}
              label="Nombre de la rutina"
              onChangeText={(value) => {
                setName(value);
                setNameError(null);
                setFormError(null);
              }}
              placeholder="ej. Tren superior, Rutina de piernas"
              returnKeyType="done"
              value={name}
            />
          </ScrollView>
        </KeyboardAvoidingView>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
});
