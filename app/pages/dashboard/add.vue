<script lang="ts" setup>
import type { FetchError } from "ofetch";

import { toTypedSchema } from "@vee-validate/zod";
import { locationInsertSchema } from "~~/lib/db/schema";

const { $csrfFetch } = useNuxtApp();
const router = useRouter();
const loading = ref(false);
const submitted = ref(false);
const submitError = ref<string | null>(null);
const { handleSubmit, errors, meta, setErrors } = useForm({
  validationSchema: toTypedSchema(locationInsertSchema),
});

// effect(() => {
//   if (errors.value) {
//     console.error("Validation errors:", errors.value);
//   }
// });

const onSubmit = handleSubmit(async (values) => {
  try {
    submitError.value = null;
    loading.value = true;
    await $csrfFetch("/api/locations", { // make this use csurf token
      method: "post",
      body: values,
    });
    submitted.value = true;
    navigateTo("/dashboard");
  }
  catch (e) {
    const error = e as FetchError;
    // console.log(error.data?.data);
    if (error.data?.data) {
      setErrors(error.data?.data);
    }

    submitError.value = error.statusMessage || "An unknown error occurred while adding the location.";
  }
  finally {
    loading.value = false;
  }
});

onBeforeRouteLeave(() => {
  if (!submitted.value && meta.value.dirty) {
    // eslint-disable-next-line no-alert
    const confirm = window.confirm("Are you sure you want to leave? You have unsaved changes.");
    if (!confirm) {
      return false;
    }
  }
  return true;
});
</script>

<template>
  <div class="container mx-auto max-w-md p-4">
    <div class="my-4">
      <h1>ADD LOCATION</h1>
      <p class="text-sm">
        A location is a place you have traveled or will travel to. It can be a city, country, state or point of
        interest. You can add specific times you visited this location after adding it.
      </p>
    </div>
    <div v-if="submitError" role="alert" class="alert alert-error">
      <Icon name="tabler:alert-circle" size="24" />
      <span>{{ submitError }}</span>
    </div>
    <form class="flex flex-col gap-2" @submit.prevent="onSubmit">
      <AppFormField
        label="Name"
        name="name"
        :disabled="loading"
        :error="errors.name"
      />
      <AppFormField
        label="Description"
        name="description"
        type="textarea"
        :disabled="loading"
        :error="errors.description"
      />
      <AppFormField
        label="Latitude"
        name="lat"
        type="number"
        :disabled="loading"
        :error="errors.lat"
      />
      <AppFormField
        label="Longitude"
        name="long"
        type="number"
        :disabled="loading"
        :error="errors.long"
      />
      <div class="flex justify-end gap-2">
        <button
          :disabled="loading"
          type="button"
          class="btn btn-outline"
          @click="router.back()"
        >
          Cancel
          <Icon name="tabler:arrow-left" size="24" />
        </button>
        <button :disabled="loading" type="submit" class="btn btn-primary">
          Add
          <span v-if="loading" class="loading loading-sm loading-spinner" />
          <Icon v-else name="tabler:circle-plus-filled" size="24" />
        </button>
      </div>
    </form>
  </div>
</template>
