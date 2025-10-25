<template>
  <div class="patient-data-simulator">
    <h2>甲状腺结节微波治疗后数据模拟器</h2>

    <!-- 数据管理按钮 -->
    <div class="management-buttons">
      <button @click="showDataManager = !showDataManager" class="manage-btn">
        {{ showDataManager ? "隐藏数据管理" : "管理基础数据" }}
      </button>
      <button @click="exportData" class="export-btn">导出基础数据</button>
      <button @click="importData" class="import-btn">导入基础数据</button>
      <button @click="generateCompleteData" class="generate-btn">
        生成完整数据
      </button>
      <button @click="exportCompleteData" class="export-complete-btn">
        导出完整数据
      </button>
      <input
        type="file"
        ref="fileInput"
        @change="handleFileImport"
        accept=".json"
        style="display: none"
      />
    </div>

    <!-- 数据补全结果 -->
    <div v-if="completeData.length > 0" class="complete-data-section">
      <h3>数据补全结果 ({{ completeData.length }} 名患者)</h3>
      <div class="data-controls">
        <button
          @click="showCompleteData = !showCompleteData"
          class="toggle-btn"
        >
          {{ showCompleteData ? "隐藏完整数据" : "显示完整数据" }}
        </button>
        <span class="data-stats"
          >补全了 {{ countCompletedDataPoints() }} 个数据点</span
        >
      </div>

      <div v-if="showCompleteData" class="complete-data-table">
        <table>
          <thead>
            <tr>
              <th>姓名</th>
              <th>术前</th>
              <th>术后1月</th>
              <th>术后3月</th>
              <th>术后6月</th>
              <th>术后9月</th>
              <th>术后12月</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="patient in completeData" :key="patient.name">
              <td class="patient-name">{{ patient.name }}</td>
              <td
                v-for="month in allMonths"
                :key="month"
                :class="getDataCellClass(patient, month)"
              >
                {{ formatPatientData(patient, month) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 其余部分保持不变 -->
    <!-- ... 基础数据管理、新患者输入等部分 ... -->
  </div>
</template>

<script>
// 在组件外部定义常量
// const POST_MONTHS = [1, 3, 6, 9, 12];
const STORAGE_KEY = "thyroid_nodule_training_data";

// 默认训练数据
const DEFAULT_TRAINING_DATA = [
  // 完整数据患者
  {
    name: "林宝红",
    data: {
      0: [36, 28, 24],
      1: [24, 17, 13],
      3: [16, 11, 11],
      6: [14, 9, 10],
      9: [13, 8, 9],
    },
  },
  {
    name: "刘飘",
    data: {
      0: [39, 21, 16],
      1: [17, 12, 12],
      3: [12, 10, 8],
      9: [9, 5, 7],
      12: [9, 6, 6],
    },
  },
  {
    name: "王吉华",
    data: {
      0: [36, 30, 32],
      1: [23, 17, 20],
      3: [15, 14, 17],
      9: [10, 9, 11],
      12: [7, 5, 5],
    },
  },
  {
    name: "黄清",
    data: {
      0: [56, 42, 24],
      1: [40, 33, 23],
      3: [37, 28, 22],
      6: [33, 24, 20],
      12: [31, 21, 16],
    },
  },
  {
    name: "吴红蓉",
    data: {
      0: [29, 19, 16],
      1: [15, 15, 7],
      3: [11, 9, 4],
      6: [8, 4, 4],
      12: [4, 4, 3],
    },
  },
  {
    name: "杜娟",
    data: {
      0: [44, 50, 37],
      1: [29, 27, 16],
      3: [22, 20, 13],
      6: [19, 16, 12],
      12: [9, 8, 6],
    },
  },
  {
    name: "冯烨林",
    data: {
      0: [44, 35, 23],
      1: [26, 22, 18],
      3: [21, 19, 15],
      6: [18, 15, 11],
      12: [10, 10, 8],
    },
  },
  {
    name: "陈伟昌",
    data: { 0: [52, 30, 20], 3: [22, 14, 14], 6: [16, 9, 7], 12: [9, 6, 4] },
  },
  {
    name: "戴亚兰",
    data: {
      0: [42, 33, 32],
      1: [10, 9, 7],
      3: [8, 7, 5],
      6: [6, 4, 4],
      12: [5, 3, 3],
    },
  },
  {
    name: "刘婷婷",
    data: {
      0: [32, 24, 18],
      1: [12, 7, 10],
      3: [12, 11, 6],
      6: [10, 8, 5],
      12: [9, 8, 6],
    },
  },
  {
    name: "朱丹枫",
    data: {
      0: [36, 33, 28],
      1: [32, 28, 20],
      3: [28, 22, 19],
      6: [23, 18, 16],
      12: [17, 13, 11],
    },
  },

  // 部分数据患者
  { name: "万海苑", data: { 0: [53, 44, 32], 3: [16, 14, 10] } },
  { name: "何淑慧", data: { 0: [38, 31, 20] } },
  { name: "李群", data: { 0: [45, 34, 24], 1: [20, 15, 9] } },
  { name: "邱碧兰", data: { 0: [47, 39, 28] } },
  { name: "胡菊英", data: { 0: [38, 38, 29], 1: [25, 22, 17] } },
  { name: "郑雪敏", data: { 0: [52, 41, 27], 1: [31, 28, 17] } },
  { name: "张卫芳", data: { 0: [34, 22, 21], 1: [24, 15, 11], 3: [14, 9, 7] } },
  { name: "林巧笑", data: { 0: [49, 40, 56], 1: [38, 32, 29] } },
  {
    name: "牟迎春",
    data: { 0: [35, 31, 21], 1: [24, 17, 13], 3: [21, 14, 10] },
  },
  {
    name: "田相瑞",
    data: { 0: [52, 42, 32], 1: [25, 17, 15], 3: [19, 14, 13] },
  },
  { name: "高莲霞", data: { 0: [24, 20, 13] } },
  { name: "刘翠芬", data: { 0: [39, 31, 20], 1: [23, 21, 16] } },
  { name: "刘静", data: { 0: [45, 32, 15] } },
  { name: "戴长年", data: { 0: [44, 38, 30] } },
  { name: "刘玉珍", data: { 0: [45, 36, 23] } },
  { name: "邹新花", data: { 0: [40, 31, 25] } },
  { name: "廖爱民", data: { 0: [58, 37, 32], 1: [28, 16, 18] } },
  { name: "林晓霞", data: { 0: [39, 24, 31], 1: [22, 18, 12] } },
  { name: "李玉平", data: { 0: [38, 26, 22] } },
  { name: "黄俊龙", data: { 0: [59, 40, 29], 1: [32, 21, 16] } },
  {
    name: "杨仕侠",
    data: { 0: [33, 27, 19], 1: [25, 14, 17], 9: [17, 10, 12] },
  },
  { name: "钟虹莉", data: { 0: [28, 16, 9], 1: [13, 11, 5] } },
  { name: "林海珊", data: { 0: [37, 32, 23], 1: [24, 13, 17] } },
  { name: "罗翠珍", data: { 0: [26, 25, 14], 1: [20, 20, 13] } },
  { name: "李秋玲", data: { 0: [36, 19, 16], 1: [15, 12, 11] } },
  { name: "陈婷婷", data: { 0: [50, 38, 27], 1: [36, 27, 22] } },
  {
    name: "呙艳",
    data: {
      0: [44, 32, 23],
      1: [35, 26, 20],
      3: [31, 19, 19],
      6: [23, 18, 15],
    },
  },
  { name: "黄华英", data: { 0: [31, 27, 16], 1: [19, 18, 14], 9: [9, 11, 6] } },
  { name: "权桂荣", data: { 0: [44, 30, 23], 1: [17, 23, 10], 12: [6, 4, 6] } },
  {
    name: "林金芳",
    data: {
      0: [43, 26, 21],
      1: [29, 28, 15],
      6: [24, 20, 15],
      12: [22, 13, 12],
    },
  },
  { name: "师娇", data: { 0: [52, 35, 25], 1: [36, 15, 21] } },
  { name: "曾祖浩", data: { 0: [43, 26, 37], 1: [28, 21, 16] } },
  { name: "吴秋霞", data: { 0: [44, 38, 20] } },
  { name: "叶荟", data: { 0: [42, 28, 19], 1: [28, 19, 15], 3: [24, 17, 14] } },
  {
    name: "陈泽磷",
    data: {
      0: [50, 36, 32],
      1: [38, 27, 23],
      3: [29, 21, 20],
      6: [28, 25, 20],
      12: [27, 23, 20],
    },
  },
  {
    name: "黄飘飘",
    data: { 0: [45, 39, 26], 3: [25, 19, 12], 12: [8, 9, 13] },
  },
  {
    name: "陶远",
    data: {
      0: [55, 37, 31],
      1: [46, 45, 26],
      3: [33, 31, 27],
      6: [32, 27, 24],
    },
  },
  {
    name: "温雯",
    data: {
      0: [33, 25, 18],
      1: [24, 22, 15],
      3: [20, 17, 14],
      6: [15, 10, 8],
      12: [15, 11, 3],
    },
  },
  { name: "史俊珊", data: { 0: [59, 31, 47], 1: [30, 24, 15] } },
  { name: "甘君", data: { 0: [31, 37, 30], 1: [27, 18, 9], 3: [20, 13, 7] } },
  {
    name: "陈以静",
    data: {
      0: [43, 32, 40],
      1: [21, 19, 18],
      3: [21, 14, 14],
      12: [14, 14, 11],
    },
  },
  {
    name: "杨翠芳",
    data: {
      0: [40, 36, 31],
      1: [30, 20, 16],
      3: [20, 16, 15],
      6: [19, 11, 12],
      12: [14, 10, 11],
    },
  },
  { name: "杨金莲", data: { 0: [41, 29, 20], 3: [20, 15, 8] } },
  { name: "周蒙", data: { 0: [30, 24, 13], 6: [11, 8, 7] } },
  { name: "孙静", data: { 0: [34, 27, 18], 1: [29, 21, 15], 3: [26, 23, 14] } },
  {
    name: "许雪玉",
    data: { 0: [31, 23, 26], 1: [27, 20, 20], 12: [17, 15, 12] },
  },
  {
    name: "周彦彦",
    data: {
      0: [59, 42, 25],
      1: [35, 22, 15],
      3: [27, 19, 13],
      12: [22, 18, 13],
    },
  },
  {
    name: "周海清",
    data: { 0: [38, 22, 31], 1: [23, 19, 10], 3: [19, 14, 8] },
  },
  { name: "陈先转", data: { 0: [37, 30, 26], 1: [31, 22, 22] } },
  { name: "孙雪珍", data: { 0: [33, 22, 20] } },
  { name: "刘静静", data: { 0: [47, 27, 20], 1: [15, 13, 12], 12: [9, 7, 6] } },
  { name: "韦瑞琼", data: { 0: [35, 31, 30], 1: [21, 17, 16] } },
];

// 添加Excel导出功能
import * as XLSX from "xlsx";

export default {
  name: "PatientDataSimulator",
  created() {
    // 在组件创建时初始化数据
    this.trainingData = this.loadTrainingData();
    this.newPatient.dimensions = this.initializeDimensions();
    this.trends = this.calculateTrends();
  },
  data() {
    // 初始化维度数据的辅助函数
    const initializeDimensions = () => {
      const dimensions = {};
      // 所有月份（0表示术前）
      const allMonths = [0, 1, 3, 6, 9, 12];
      allMonths.forEach((month) => {
        dimensions[month] = { length: null, width: null, height: null };
      });
      return dimensions;
    };

    // 从本地存储加载训练数据;
    const loadTrainingData = () => {
      try {
        const savedData = localStorage.getItem(STORAGE_KEY);
        if (savedData) {
          const parsedData = JSON.parse(savedData);
          // 检查是否是旧格式，如果是则转换
          if (
            parsedData.length > 0 &&
            parsedData[0].data &&
            Array.isArray(parsedData[0].data[0])
          ) {
            return convertToDimensionFormat(parsedData);
          }
          return parsedData;
        }
      } catch (error) {
        console.error("加载训练数据失败:", error);
      }
      return DEFAULT_TRAINING_DATA;
    };
    // ... 其他data保持不变
    return {
      // ... 其他数据
      completeData: [], // 存储补全后的数据
      showCompleteData: false,
      newPatient: {
        name: "",
        dimensions: this.initializeDimensions(),
      },
      simulatedResult: null,
      similarPatients: [],
      trends: {},
      showDataManager: false, // 确保这里有定义
      // 术后观察月份
      postMonths: [1, 3, 6, 9, 12],
      // 所有月份（0表示术前）
      allMonths: [0, 1, 3, 6, 9, 12],
      trainingData: [
        {
          name: "林宝红",
          data: {
            0: [36, 28, 24],
            1: [24, 17, 13],
            3: [16, 11, 11],
            6: [14, 9, 10],
            9: [13, 8, 9],
          },
        },
        {
          name: "刘飘",
          data: {
            0: [39, 21, 16],
            1: [17, 12, 12],
            3: [12, 10, 8],
            9: [9, 5, 7],
            12: [9, 6, 6],
          },
        },
        {
          name: "王吉华",
          data: {
            0: [36, 30, 32],
            1: [23, 17, 20],
            3: [15, 14, 17],
            9: [10, 9, 11],
            12: [7, 5, 5],
          },
        },
        {
          name: "黄清",
          data: {
            0: [56, 42, 24],
            1: [40, 33, 23],
            3: [37, 28, 22],
            6: [33, 24, 20],
            12: [31, 21, 16],
          },
        },
        {
          name: "吴红蓉",
          data: {
            0: [29, 19, 16],
            1: [15, 15, 7],
            3: [11, 9, 4],
            6: [8, 4, 4],
            12: [4, 4, 3],
          },
        },
        {
          name: "杜娟",
          data: {
            0: [44, 50, 37],
            1: [29, 27, 16],
            3: [22, 20, 13],
            6: [19, 16, 12],
            12: [9, 8, 6],
          },
        },
        {
          name: "冯烨林",
          data: {
            0: [44, 35, 23],
            1: [26, 22, 18],
            3: [21, 19, 15],
            6: [18, 15, 11],
            12: [10, 10, 8],
          },
        },
        {
          name: "陈伟昌",
          data: {
            0: [52, 30, 20],
            3: [22, 14, 14],
            6: [16, 9, 7],
            12: [9, 6, 4],
          },
        },
        {
          name: "戴亚兰",
          data: {
            0: [42, 33, 32],
            1: [10, 9, 7],
            3: [8, 7, 5],
            6: [6, 4, 4],
            12: [5, 3, 3],
          },
        },
        {
          name: "刘婷婷",
          data: {
            0: [32, 24, 18],
            1: [12, 7, 10],
            3: [12, 11, 6],
            6: [10, 8, 5],
            12: [9, 8, 6],
          },
        },
        {
          name: "朱丹枫",
          data: {
            0: [36, 33, 28],
            1: [32, 28, 20],
            3: [28, 22, 19],
            6: [23, 18, 16],
            12: [17, 13, 11],
          },
        },

        // 部分数据患者
        { name: "万海苑", data: { 0: [53, 44, 32], 3: [16, 14, 10] } },
        { name: "何淑慧", data: { 0: [38, 31, 20] } },
        { name: "李群", data: { 0: [45, 34, 24], 1: [20, 15, 9] } },
        { name: "邱碧兰", data: { 0: [47, 39, 28] } },
        { name: "胡菊英", data: { 0: [38, 38, 29], 1: [25, 22, 17] } },
        { name: "郑雪敏", data: { 0: [52, 41, 27], 1: [31, 28, 17] } },
        {
          name: "张卫芳",
          data: { 0: [34, 22, 21], 1: [24, 15, 11], 3: [14, 9, 7] },
        },
        { name: "林巧笑", data: { 0: [49, 40, 56], 1: [38, 32, 29] } },
        {
          name: "牟迎春",
          data: { 0: [35, 31, 21], 1: [24, 17, 13], 3: [21, 14, 10] },
        },
        {
          name: "田相瑞",
          data: { 0: [52, 42, 32], 1: [25, 17, 15], 3: [19, 14, 13] },
        },
        { name: "高莲霞", data: { 0: [24, 20, 13] } },
        { name: "刘翠芬", data: { 0: [39, 31, 20], 1: [23, 21, 16] } },
        { name: "刘静", data: { 0: [45, 32, 15] } },
        { name: "戴长年", data: { 0: [44, 38, 30] } },
        { name: "刘玉珍", data: { 0: [45, 36, 23] } },
        { name: "邹新花", data: { 0: [40, 31, 25] } },
        { name: "廖爱民", data: { 0: [58, 37, 32], 1: [28, 16, 18] } },
        { name: "林晓霞", data: { 0: [39, 24, 31], 1: [22, 18, 12] } },
        { name: "李玉平", data: { 0: [38, 26, 22] } },
        { name: "黄俊龙", data: { 0: [59, 40, 29], 1: [32, 21, 16] } },
        {
          name: "杨仕侠",
          data: { 0: [33, 27, 19], 1: [25, 14, 17], 9: [17, 10, 12] },
        },
        { name: "钟虹莉", data: { 0: [28, 16, 9], 1: [13, 11, 5] } },
        { name: "林海珊", data: { 0: [37, 32, 23], 1: [24, 13, 17] } },
        { name: "罗翠珍", data: { 0: [26, 25, 14], 1: [20, 20, 13] } },
        { name: "李秋玲", data: { 0: [36, 19, 16], 1: [15, 12, 11] } },
        { name: "陈婷婷", data: { 0: [50, 38, 27], 1: [36, 27, 22] } },
        {
          name: "呙艳",
          data: {
            0: [44, 32, 23],
            1: [35, 26, 20],
            3: [31, 19, 19],
            6: [23, 18, 15],
          },
        },
        {
          name: "黄华英",
          data: { 0: [31, 27, 16], 1: [19, 18, 14], 9: [9, 11, 6] },
        },
        {
          name: "权桂荣",
          data: { 0: [44, 30, 23], 1: [17, 23, 10], 12: [6, 4, 6] },
        },
        {
          name: "林金芳",
          data: {
            0: [43, 26, 21],
            1: [29, 28, 15],
            6: [24, 20, 15],
            12: [22, 13, 12],
          },
        },
        { name: "师娇", data: { 0: [52, 35, 25], 1: [36, 15, 21] } },
        { name: "曾祖浩", data: { 0: [43, 26, 37], 1: [28, 21, 16] } },
        { name: "吴秋霞", data: { 0: [44, 38, 20] } },
        {
          name: "叶荟",
          data: { 0: [42, 28, 19], 1: [28, 19, 15], 3: [24, 17, 14] },
        },
        {
          name: "陈泽磷",
          data: {
            0: [50, 36, 32],
            1: [38, 27, 23],
            3: [29, 21, 20],
            6: [28, 25, 20],
            12: [27, 23, 20],
          },
        },
        {
          name: "黄飘飘",
          data: { 0: [45, 39, 26], 3: [25, 19, 12], 12: [8, 9, 13] },
        },
        {
          name: "陶远",
          data: {
            0: [55, 37, 31],
            1: [46, 45, 26],
            3: [33, 31, 27],
            6: [32, 27, 24],
          },
        },
        {
          name: "温雯",
          data: {
            0: [33, 25, 18],
            1: [24, 22, 15],
            3: [20, 17, 14],
            6: [15, 10, 8],
            12: [15, 11, 3],
          },
        },
        { name: "史俊珊", data: { 0: [59, 31, 47], 1: [30, 24, 15] } },
        {
          name: "甘君",
          data: { 0: [31, 37, 30], 1: [27, 18, 9], 3: [20, 13, 7] },
        },
        {
          name: "陈以静",
          data: {
            0: [43, 32, 40],
            1: [21, 19, 18],
            3: [21, 14, 14],
            12: [14, 14, 11],
          },
        },
        {
          name: "杨翠芳",
          data: {
            0: [40, 36, 31],
            1: [30, 20, 16],
            3: [20, 16, 15],
            6: [19, 11, 12],
            12: [14, 10, 11],
          },
        },
        { name: "杨金莲", data: { 0: [41, 29, 20], 3: [20, 15, 8] } },
        { name: "周蒙", data: { 0: [30, 24, 13], 6: [11, 8, 7] } },
        {
          name: "孙静",
          data: { 0: [34, 27, 18], 1: [29, 21, 15], 3: [26, 23, 14] },
        },
        {
          name: "许雪玉",
          data: { 0: [31, 23, 26], 1: [27, 20, 20], 12: [17, 15, 12] },
        },
        {
          name: "周彦彦",
          data: {
            0: [59, 42, 25],
            1: [35, 22, 15],
            3: [27, 19, 13],
            12: [22, 18, 13],
          },
        },
        {
          name: "周海清",
          data: { 0: [38, 22, 31], 1: [23, 19, 10], 3: [19, 14, 8] },
        },
        { name: "陈先转", data: { 0: [37, 30, 26], 1: [31, 22, 22] } },
        { name: "孙雪珍", data: { 0: [33, 22, 20] } },
        {
          name: "刘静静",
          data: { 0: [47, 27, 20], 1: [15, 13, 12], 12: [9, 7, 6] },
        },
        { name: "韦瑞琼", data: { 0: [35, 31, 30], 1: [21, 17, 16] } },
      ],
    };
  },

  methods: {
    // 加载训练数据
    // loadTrainingData() {
    //   try {
    //     const savedData = localStorage.getItem(STORAGE_KEY);
    //     if (savedData) {
    //       const parsedData = JSON.parse(savedData);
    //       // 检查是否是旧格式，如果是则转换
    //       if (
    //         parsedData.length > 0 &&
    //         parsedData[0].data &&
    //         Array.isArray(parsedData[0].data[0])
    //       ) {
    //         this.trainingData = this.convertToDimensionFormat(parsedData);
    //       } else {
    //         this.trainingData = parsedData;
    //       }
    //     } else {
    //       this.trainingData = DEFAULT_TRAINING_DATA;
    //     }
    //   } catch (error) {
    //     console.error("加载训练数据失败:", error);
    //     this.trainingData = DEFAULT_TRAINING_DATA;
    //   }
    // },

    // 转换数据格式
    convertToDimensionFormat(oldData) {
      return oldData.map((patient) => {
        const dimensions = {};
        Object.keys(patient.data).forEach((month) => {
          const [length, width, height] = patient.data[month];
          dimensions[month] = { length, width, height };
        });
        return {
          name: patient.name,
          dimensions: dimensions,
        };
      });
    },
    // 初始化维度数据
    initializeDimensions() {
      const dimensions = {};
      this.allMonths.forEach((month) => {
        dimensions[month] = { length: null, width: null, height: null };
      });
      return dimensions;
    },

    // 从本地存储加载训练数据
    // loadTrainingData() {
    //   try {
    //     const savedData = localStorage.getItem(STORAGE_KEY);
    //     if (savedData) {
    //       const parsedData = JSON.parse(savedData);
    //       // 检查是否是旧格式，如果是则转换
    //       if (
    //         parsedData.length > 0 &&
    //         parsedData[0].data &&
    //         Array.isArray(parsedData[0].data[0])
    //       ) {
    //         return this.convertToDimensionFormat(parsedData);
    //       }
    //       return parsedData;
    //     }
    //   } catch (error) {
    //     console.error("加载训练数据失败:", error);
    //   }
    //   return DEFAULT_TRAINING_DATA;
    // },

    // 数据格式转换方法
    // convertToDimensionFormat(oldData) {
    //   return oldData.map((patient) => {
    //     const dimensions = {};
    //     Object.keys(patient.data).forEach((month) => {
    //       const [length, width, height] = patient.data[month];
    //       dimensions[month] = { length, width, height };
    //     });
    //     return {
    //       name: patient.name,
    //       dimensions: dimensions,
    //     };
    //   });
    // },
    // 生成完整数据
    generateCompleteData() {
      this.completeData = this.trainingData.map((patient) => {
        // 创建患者数据的深拷贝
        const completePatient = {
          name: patient.name,
          data: { ...patient.data },
          originalData: { ...patient.data }, // 保存原始数据用于标记
          simulatedData: {}, // 记录哪些数据是模拟的
        };

        // 按时间顺序补全缺失的月份数据
        const sortedMonths = [0, ...this.postMonths].sort((a, b) => a - b);

        sortedMonths.forEach((month) => {
          if (!completePatient.data[month]) {
            // 模拟缺失的数据
            completePatient.data[month] = this.simulateMonthDataForComplete(
              month,
              completePatient.data,
              patient.name
            );
            completePatient.simulatedData[month] = true;
          }
        });

        // 确保数据单调递减
        this.ensureMonotonicDecrease(completePatient.data);

        return completePatient;
      });

      this.$nextTick(() => {
        this.showCompleteData = true;
      });
    },

    // 为数据补全专门优化的模拟方法
    simulateMonthDataForComplete(targetMonth, existingData) {
      // 找到最接近的已知数据点
      const knownMonths = Object.keys(existingData)
        .map(Number)
        .filter((month) => existingData[month])
        .sort((a, b) => a - b);

      if (knownMonths.length === 0) {
        return this.getAverageData(targetMonth);
      }

      // 找到前一个和后一个已知月份
      let prevMonth = null;
      let nextMonth = null;

      for (let i = 0; i < knownMonths.length; i++) {
        if (knownMonths[i] < targetMonth) {
          prevMonth = knownMonths[i];
        }
        if (knownMonths[i] > targetMonth && !nextMonth) {
          nextMonth = knownMonths[i];
        }
      }

      if (prevMonth !== null && nextMonth !== null) {
        // 在两个已知点之间插值
        return this.interpolateData(
          prevMonth,
          existingData[prevMonth],
          nextMonth,
          existingData[nextMonth],
          targetMonth
        );
      } else if (prevMonth !== null) {
        // 只有前一个点，使用趋势预测
        return this.predictFromPreviousForComplete(
          prevMonth,
          existingData[prevMonth],
          targetMonth
        );
      } else {
        // 只有后一个点，使用趋势反向预测
        return this.predictFromNextForComplete(
          nextMonth,
          existingData[nextMonth],
          targetMonth
        );
      }
    },

    // 优化的前向预测
    predictFromPreviousForComplete(fromMonth, fromData, targetMonth) {
      const monthDiff = targetMonth - fromMonth;

      // 基于所有患者的真实数据计算趋势
      let totalReduction = [0, 0, 0];
      let count = 0;

      this.trainingData.forEach((patient) => {
        const patientDataArray = this.dimensionsToArray(patient.dimensions);
        if (patientDataArray[fromMonth] && patientDataArray[targetMonth]) {
          for (let i = 0; i < 3; i++) {
            const fromVal = patientDataArray[fromMonth][i];
            const toVal = patientDataArray[targetMonth][i];
            if (fromVal > 0) {
              totalReduction[i] += (fromVal - toVal) / fromVal;
              count++;
            }
          }
        }
      });

      if (count > 3) {
        // 至少有3个数据点才使用统计趋势
        const avgReduction = totalReduction.map((val) => val / (count / 3));
        return fromData.map((val, index) => {
          const reduction = val * avgReduction[index];
          return Math.max(1, Math.round(val - reduction));
        });
      }

      // 使用基于时间间隔的默认减少率
      const defaultReduction = Math.min(0.6, 0.25 * monthDiff);
      return fromData.map((val) =>
        Math.max(1, Math.round(val * (1 - defaultReduction)))
      );
    },

    // 优化的反向预测
    predictFromNextForComplete(toMonth, toData, targetMonth) {
      const monthDiff = toMonth - targetMonth;

      // 基于所有患者的真实数据计算反向趋势
      let totalGrowth = [0, 0, 0];
      let count = 0;

      this.trainingData.forEach((patient) => {
        const patientDataArray = this.dimensionsToArray(patient.dimensions);
        if (patientDataArray[targetMonth] && patientDataArray[toMonth]) {
          for (let i = 0; i < 3; i++) {
            const fromVal = patientDataArray[targetMonth][i];
            const toVal = patientDataArray[toMonth][i];
            if (fromVal > 0) {
              totalGrowth[i] += (toVal - fromVal) / fromVal;
              count++;
            }
          }
        }
      });

      if (count > 3) {
        const avgGrowth = totalGrowth.map((val) => val / (count / 3));
        return toData.map((val, index) => {
          const growth = val * avgGrowth[index];
          return Math.round(val + growth);
        });
      }

      // 使用基于时间间隔的默认增长率
      const defaultGrowth = Math.min(0.5, 0.2 * monthDiff);
      return toData.map((val) => Math.round(val * (1 + defaultGrowth)));
    },

    // 导出完整数据到Excel
    exportCompleteData() {
      if (this.completeData.length === 0) {
        alert("请先生成完整数据");
        return;
      }

      try {
        // 准备Excel数据
        const excelData = this.completeData.map((patient) => {
          const row = {
            姓名: patient.name,
          };

          // 添加每个月份的数据
          this.allMonths.forEach((month) => {
            const label = month === 0 ? "术前" : `术后${month}月`;
            const data = patient.data[month];
            if (data) {
              row[label] = `${data[0]}×${data[1]}×${data[2]}mm`;
              // 标记模拟数据
              if (patient.simulatedData && patient.simulatedData[month]) {
                row[label + "(模拟)"] = "是";
              }
            }
          });

          return row;
        });

        // 创建工作簿
        const wb = XLSX.utils.book_new();
        const ws = XLSX.utils.json_to_sheet(excelData);

        // 设置列宽
        const colWidths = [
          { wch: 10 }, // 姓名
          { wch: 15 }, // 术前
          { wch: 15 }, // 术后1月
          { wch: 15 }, // 术后3月
          { wch: 15 }, // 术后6月
          { wch: 15 }, // 术后9月
          { wch: 15 }, // 术后12月
          { wch: 10 }, // 模拟标记
        ];
        ws["!cols"] = colWidths;

        // 添加工作表
        XLSX.utils.book_append_sheet(wb, ws, "甲状腺结节数据");

        // 导出Excel文件
        const fileName = `甲状腺结节完整数据_${
          new Date().toISOString().split("T")[0]
        }.xlsx`;
        XLSX.writeFile(wb, fileName);

        alert("完整数据导出成功！");
      } catch (error) {
        console.error("导出失败:", error);
        alert("导出失败，请检查控制台获取详细信息。");
      }
    },

    // 计算补全的数据点数量
    countCompletedDataPoints() {
      let count = 0;
      this.completeData.forEach((patient) => {
        this.allMonths.forEach((month) => {
          if (patient.simulatedData && patient.simulatedData[month]) {
            count++;
          }
        });
      });
      return count;
    },

    // 获取数据单元格的CSS类
    getDataCellClass(patient, month) {
      if (patient.simulatedData && patient.simulatedData[month]) {
        return "simulated-cell";
      }
      return "original-cell";
    },

    // 格式化患者数据显示
    formatPatientData(patient, month) {
      const data = patient.data[month];
      if (!data) return "-";

      const formatted = `${data[0]}×${data[1]}×${data[2]}`;
      if (patient.simulatedData && patient.simulatedData[month]) {
        return `${formatted} (模拟)`;
      }
      return formatted;
    },

    // 确保数据单调递减
    ensureMonotonicDecrease(data) {
      const allMonths = [0, ...this.postMonths].sort((a, b) => a - b);

      for (let i = 1; i < allMonths.length; i++) {
        const currentMonth = allMonths[i];
        const prevMonth = allMonths[i - 1];

        if (data[currentMonth] && data[prevMonth]) {
          // 确保当前月份的数据不大于前一个月份的数据
          for (let j = 0; j < 3; j++) {
            if (data[currentMonth][j] > data[prevMonth][j]) {
              data[currentMonth][j] = Math.max(
                1,
                Math.round(data[prevMonth][j] * 0.85)
              );
            }
          }
        }
      }
    },

    // 其余方法保持不变...
    // ... 其他已有方法
  },
};
</script>

<style scoped>
/* 新增按钮样式 */
.generate-btn,
.export-complete-btn {
  background: #28a745;
  color: white;
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  margin-left: 10px;
}

.export-complete-btn {
  background: #17a2b8;
}

.generate-btn:hover {
  background: #218838;
}

.export-complete-btn:hover {
  background: #138496;
}

/* 完整数据区域样式 */
.complete-data-section {
  margin-bottom: 30px;
  padding: 25px;
  border: 1px solid #e1e5e9;
  border-radius: 12px;
  background: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
}

.data-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
}

.toggle-btn {
  background: #6c757d;
  color: white;
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.toggle-btn:hover {
  background: #545b62;
}

.data-stats {
  font-weight: bold;
  color: #28a745;
}

/* 数据表格样式 */
.complete-data-table {
  max-height: 600px;
  overflow-y: auto;
  border: 1px solid #dee2e6;
  border-radius: 8px;
}

table {
  width: 100%;
  border-collapse: collapse;
  background: white;
}

th,
td {
  padding: 12px;
  text-align: center;
  border: 1px solid #dee2e6;
}

th {
  background: #343a40;
  color: white;
  font-weight: bold;
  position: sticky;
  top: 0;
  z-index: 10;
}

.patient-name {
  font-weight: bold;
  background: #f8f9fa;
  position: sticky;
  left: 0;
  z-index: 5;
}

.original-cell {
  background: #d4edda;
  color: #155724;
}

.simulated-cell {
  background: #fff3cd;
  color: #856404;
}

.original-cell,
.simulated-cell {
  font-weight: 500;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .complete-data-table {
    font-size: 12px;
  }

  th,
  td {
    padding: 6px;
  }

  .management-buttons {
    flex-direction: column;
    gap: 10px;
  }

  .management-buttons button {
    width: 100%;
  }
}
</style>
