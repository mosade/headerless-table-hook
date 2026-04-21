import { createApp } from 'vue';
import {
  NAlert,
  NButton,
  NCard,
  NConfigProvider,
  NDataTable,
  NEmpty,
  NForm,
  NFormItem,
  NInput,
  NPagination,
  NSelect,
  NSpace,
  NSpin,
  NStatistic,
  NTag,
  NThing,
  create,
} from 'naive-ui';
import App from './App.vue';
import './style.css';

const naive = create({
  components: [
    NAlert,
    NButton,
    NCard,
    NConfigProvider,
    NDataTable,
    NEmpty,
    NForm,
    NFormItem,
    NInput,
    NPagination,
    NSelect,
    NSpace,
    NSpin,
    NStatistic,
    NTag,
    NThing,
  ],
});

createApp(App).use(naive).mount('#app');
