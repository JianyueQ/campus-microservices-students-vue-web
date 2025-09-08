<template>
  <div class="schedule-query">
    <!-- 表单筛选区域 -->
    <el-form :inline="true" label-width="80px" v-show="showSearch">
      <el-form-item label="课程名称">
        <el-input
            v-model="queryParams.courseName"
            clearable
            placeholder="请输入课程名称"
            @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="学期">
        <el-input
            v-model="queryParams.semester"
            clearable
            placeholder="请输入学期"
            @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="授课教师">
        <el-input
            v-model="queryParams.teacherName"
            clearable
            placeholder="请输入授课教师"
            @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleQuery" :icon="Search">搜索</el-button>
        <el-button @click="resetQuery" :icon="Refresh">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作按钮区域 -->
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5" :offset="22">
        <el-tooltip :content="showSearch ? '隐藏搜索' : '显示搜索'" placement="top">
          <el-button plain :icon="Search" @click="toggleSearch" circle></el-button>
        </el-tooltip>
      </el-col>
      <el-col :span="1.5">
        <el-tooltip content="刷新" placement="top">
          <el-button plain :icon="Refresh" @click="refreshData" circle></el-button>
        </el-tooltip>
      </el-col>
    </el-row>

    <!-- 数据表格区域 -->
    <el-table
        v-loading="loading"
        :data="tableData"
        @selection-change="handleSelectionChange"
    >
      <el-table-column type="index" label="序号" width="70" align="center"/>
      <el-table-column label="课程名称" prop="courseName" show-overflow-tooltip/>
      <el-table-column label="授课教师" prop="teacherName" align="center"/>
      <el-table-column label="学期" prop="semester" align="center"/>
      <el-table-column label="课程类型" prop="courseType" align="center">
        <template #default="scope">
          <el-tag :type="getCourseTypeTag(scope.row.courseType)">
            {{ getCourseTypeName(scope.row.courseType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="考核方式" prop="assessmentType" align="center">
        <template #default="scope">
          {{ getAssessmentTypeName(scope.row.assessmentType) }}
        </template>
      </el-table-column>
      <el-table-column label="选课时间" prop="selectionTime" align="center">
        <template #default="scope">
          {{ formatDateTime(scope.row.selectionTime) }}
        </template>
      </el-table-column>
      <el-table-column label="状态" prop="status" align="center">
        <template #default="scope">
          <el-tag :type="getStatusType(scope.row.status)">
            {{ getStatusName(scope.row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" :icon="View" @click="handleView(scope.row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页区域 -->
    <el-pagination
        background
        layout="total, sizes, prev, pager, next, jumper"
        :total="total"
        :page-size="queryParams.pageSize"
        :current-page="queryParams.pageNum"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
    />

    <!-- 查看详情弹窗 -->
    <el-dialog :title="detailDialogTitle" v-model="detailDialogVisible" width="60%">
      <el-form label-width="120px">
        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程名称:</span>
              </template>
              <span class="form-value">{{ detailData.courseName || '-' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程编码:</span>
              </template>
              <span class="form-value">{{ detailData.courseCode || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">授课教师:</span>
              </template>
              <span class="form-value">{{ detailData.teacherName || '-' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">学期:</span>
              </template>
              <span class="form-value">{{ detailData.semester || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程类型:</span>
              </template>
              <span class="form-value">{{ getCourseTypeName(detailData.courseType) }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">考核方式:</span>
              </template>
              <span class="form-value">{{ getAssessmentTypeName(detailData.assessmentType) }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">理论学时:</span>
              </template>
              <span class="form-value">{{ detailData.theoryHours || '-' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">实践学时:</span>
              </template>
              <span class="form-value">{{ detailData.practiceHours || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">总学时:</span>
              </template>
              <span class="form-value">{{ detailData.totalHours || '-' }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">选课时间:</span>
              </template>
              <span class="form-value">{{ formatDateTime(detailData.selectionTime) || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">状态:</span>
              </template>
              <span class="form-value">{{ getStatusName(detailData.status) }}</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item>
              <template #label>
                <span class="bold-label">上课时间地点:</span>
              </template>
              <span class="form-value">{{ detailData.scheduleInfo || '-' }}</span>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="24">
            <el-form-item>
              <template #label>
                <span class="bold-label">课程描述:</span>
              </template>
              <div class="form-value content-box">{{ detailData.description || '暂无描述' }}</div>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="detailDialogVisible = false">关 闭</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import {onMounted, reactive, ref} from 'vue'
import {ElMessage} from 'element-plus'
import {Refresh, Search, View} from "@element-plus/icons-vue"
import {getCourseDetailService, getStudentScheduleService} from "@/api/schedule.js"

const queryParams = reactive({
  courseName: '',
  semester: '',
  teacherName: '',
  pageNum: 1,
  pageSize: 10
})

// 控制搜索区域显示/隐藏
const showSearch = ref(true)

// 切换搜索区域显示状态
const toggleSearch = () => {
  showSearch.value = !showSearch.value
}

const loading = ref(true)
const tableData = ref([])
const total = ref(0)
const multipleSelection = ref([])

// 获取课程类型名称
const getCourseTypeName = (type) => {
  switch (type) {
    case 1:
      return '必修'
    case 2:
      return '选修'
    case 3:
      return '公选'
    default:
      return '未知'
  }
}

// 获取课程类型标签类型
const getCourseTypeTag = (type) => {
  switch (type) {
    case 1:
      return 'primary' // 必修用蓝色
    case 2:
      return 'success' // 选修用绿色
    case 3:
      return 'warning' // 公选用橙色
    default:
      return ''
  }
}

// 获取考核方式名称
const getAssessmentTypeName = (type) => {
  switch (type) {
    case 1:
      return '考试'
    case 2:
      return '考查'
    default:
      return '未知'
  }
}

// 获取状态名称
const getStatusName = (status) => {
  switch (status) {
    case 1:
      return '已选'
    case 2:
      return '已取消'
    case 3:
      return '已结课'
    default:
      return '未知'
  }
}

// 获取状态标签类型
const getStatusType = (status) => {
  switch (status) {
    case 1:
      return 'success' // 已选用绿色
    case 2:
      return 'info' // 已取消用灰色
    case 3:
      return 'warning' // 已结课用橙色
    default:
      return ''
  }
}

const handleQuery = () => {
  queryParams.pageNum = 1
  getList()
}

const resetQuery = () => {
  Object.assign(queryParams, {
    courseName: '',
    semester: '',
    teacherName: '',
    pageNum: 1,
    pageSize: 10
  })
  handleQuery()
}

const refreshData = () => {
  loading.value = true
  setTimeout(() => {
    getList()
    loading.value = false
  }, 1000)
}

const getList = async () => {
  loading.value = true
  try {
    const res = await getStudentScheduleService(queryParams)
    tableData.value = res.data.records || []
    total.value = res.data.total || 0
  } catch (error) {
    console.error('获取课表失败:', error)
    ElMessage.error('获取课表失败')
  } finally {
    loading.value = false
  }
}

const handleSelectionChange = (selection) => {
  multipleSelection.value = selection
}

const handleSizeChange = (val) => {
  queryParams.pageSize = val
  getList()
}

const handleCurrentChange = (val) => {
  queryParams.pageNum = val
  getList()
}

// 查看详情弹窗相关
const detailDialogVisible = ref(false)
const detailDialogTitle = ref('课程详情')
const detailData = ref({})

// 查看详情
const handleView = async (row) => {
  try {
    const res = await getCourseDetailService(row.id)
    detailData.value = res.data
    detailDialogVisible.value = true
  } catch (error) {
    ElMessage.error('获取详情失败')
    console.error(error)
  }
}

// 格式化日期时间
const formatDateTime = (dateTimeStr) => {
  if (!dateTimeStr) return '-'
  return dateTimeStr.replace('T', ' ')
}

// 初始化加载数据
onMounted(() => {
  getList()
})
</script>

<style lang="scss" scoped>
.schedule-query {
  padding: 20px;

  .el-form-item {
    margin-bottom: 15px;
  }

  .el-table {
    margin-top: 15px;
  }

  .el-pagination {
    margin-top: 15px;
    text-align: right;
  }

  .mb8 {
    margin-bottom: 8px;
  }

  .bold-label {
    font-weight: bold;
    font-size: 16px;
  }

  .form-value {
    font-size: 14px;
  }

  .content-box {
    white-space: pre-wrap;
    line-height: 1.5;
    padding: 10px;
    background-color: #f5f7fa;
    border-radius: 4px;
    min-height: 100px;
  }
}
</style>
