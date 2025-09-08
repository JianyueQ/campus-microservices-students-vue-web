<template>
  <div class="score-query">
    <el-container>
      <!-- 左侧课程树 -->
      <el-aside ref="asideRef" :width="asideWidth" class="tree-aside">
        <div class="tree-container">
          <el-input
              v-model="searchCourse"
              placeholder="请输入课程名称"
              :prefix-icon="Search"
              clearable
              @keyup.enter="filterCourse"
              style="margin-bottom: 10px;"
          />
          <el-tree
              :data="courseData"
              node-key="id"
              default-expand-all
              :props="courseProps"
              @node-click="handleCourseClick"
              :filter-node-method="filterNode"
              ref="courseTreeRef"
          >
          </el-tree>
        </div>
      </el-aside>

      <!-- 分隔线 -->
      <div class="resize-handle" @mousedown.prevent="startResize"></div>

      <!-- 右侧主内容区域 -->
      <el-main ref="mainRef">
        <!-- 表单筛选区域 -->
        <el-form :inline="true" label-width="70px" v-show="showSearch">
          <el-form-item >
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
          <el-table-column label="考核方式" prop="assessmentType" align="center">
            <template #default="scope">
              {{ getAssessmentTypeName(scope.row.assessmentType) }}
            </template>
          </el-table-column>
          <el-table-column label="成绩分数" prop="score" align="center">
            <template #default="scope">
              <span :class="getScoreClass(scope.row.score)">{{ scope.row.score !== null ? scope.row.score : '未录入' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="成绩等级" prop="gradeLevel" align="center">
            <template #default="scope">
              <el-tag :type="getGradeLevelType(scope.row.gradeLevel)">
                {{ scope.row.gradeLevel || '未评定' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="状态" prop="status" align="center">
            <template #default="scope">
              <el-tag :type="getStatusType(scope.row.status)">
                {{ getStatusName(scope.row.status) }}
              </el-tag>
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
      </el-main>
    </el-container>
  </div>
</template>

<script setup>
import { nextTick, onMounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh, Search } from "@element-plus/icons-vue"
import { getGradeByCourseAndStudentService } from "@/api/score.js"
import { getCourseListService } from "@/api/attendance.js"

const queryParams = reactive({
  courseId: null,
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

// 课程树相关
const courseData = ref([])
const courseProps = {
  children: 'children',
  label: 'name'
}
const searchCourse = ref('')
const courseTreeRef = ref()
const asideRef = ref()
const asideWidth = ref('200px')
const isResizing = ref(false)
const startX = ref(0)
const startWidth = ref(0)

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

// 获取成绩分数的样式类
const getScoreClass = (score) => {
  if (score === null) return ''
  if (score >= 90) return 'excellent-score'
  if (score >= 80) return 'good-score'
  if (score >= 70) return 'average-score'
  if (score >= 60) return 'pass-score'
  return 'fail-score'
}

// 获取成绩等级标签类型
const getGradeLevelType = (level) => {
  switch (level) {
    case 'A+':
    case 'A':
      return 'success'
    case 'B+':
    case 'B':
      return 'primary'
    case 'C+':
    case 'C':
      return 'warning'
    case 'D':
      return 'danger'
    case 'F':
      return 'danger'
    default:
      return ''
  }
}

// 获取状态名称
const getStatusName = (status) => {
  switch (status) {
    case 1:
      return '正常'
    case 2:
      return '补考'
    case 3:
      return '重修'
    default:
      return '未知'
  }
}

// 获取状态标签类型
const getStatusType = (status) => {
  switch (status) {
    case 1:
      return 'success' // 正常用绿色
    case 2:
      return 'warning' // 补考用橙色
    case 3:
      return 'danger' // 重修用红色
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
  if (!queryParams.courseId) {
    tableData.value = []
    total.value = 0
    return
  }

  loading.value = true
  try {
    // 调用根据课程ID和学生ID获取成绩的接口
    const res = await getGradeByCourseAndStudentService(queryParams.courseId)
    const gradeData = res.data || {}

    // 将单个成绩对象转换为数组以适配表格显示
    const dataList = [gradeData]
    tableData.value = dataList
    total.value = dataList.length
  } catch (error) {
    console.error('获取成绩失败:', error)
    ElMessage.error('获取成绩失败')
    tableData.value = []
    total.value = 0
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

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true
  return data.name.includes(value)
}

// 处理课程搜索
const filterCourse = () => {
  courseTreeRef.value.filter(searchCourse.value)
}

// 开始拖拽
const startResize = (e) => {
  isResizing.value = true
  startX.value = e.clientX
  startWidth.value = parseInt(asideWidth.value) || 200
  document.addEventListener('mousemove', resize)
  document.addEventListener('mouseup', stopResize)
}

// 拖拽中
const resize = (e) => {
  if (!isResizing.value) return
  const diff = e.clientX - startX.value
  const newWidth = startWidth.value + diff
  if (newWidth >= 100 && newWidth <= 400) {
    asideWidth.value = `${newWidth}px`
  }
}

// 停止拖拽
const stopResize = () => {
  isResizing.value = false
  document.removeEventListener('mousemove', resize)
  document.removeEventListener('mouseup', stopResize)
}

// 处理课程点击
const handleCourseClick = (course) => {
  queryParams.courseId = course.id
  // 重置分页
  queryParams.pageNum = 1
  getList()
}

// 加载课程树数据
const loadTreeData = async () => {
  try {
    const res = await getCourseListService()
    if (res.data) {
      courseData.value = res.data.map(course => ({
        id: course.id,
        name: course.name,
        children: []
      }))

      // 默认加载第一个课程的成绩
      if (courseData.value.length > 0) {
        await nextTick(() => {
          const firstCourse = courseData.value[0]
          handleCourseClick(firstCourse)
        })
      }
    }
  } catch (error) {
    console.error('加载课程数据失败:', error)
  }
}

// 监听搜索课程关键词变化
watch(searchCourse, (val) => {
  courseTreeRef.value.filter(val)
})

// 初始化加载数据
onMounted(() => {
  loadTreeData()
})
</script>

<style lang="scss" scoped>
.score-query {
  padding: 20px;
  height: calc(100vh - 120px);

  .el-container {
    height: 100%;
  }

  .tree-aside {
    height: 100%;
    overflow: auto;
    border-right: 1px solid #e6e6e6;
    background-color: #f5f7fa;

    .tree-container {
      padding: 15px;
      box-sizing: border-box;
    }
  }

  .resize-handle {
    width: 5px;
    height: 100%;
    background-color: #dcdfe6;
    cursor: col-resize;
    position: relative;
    z-index: 100;

    &:hover {
      background-color: #909399;
    }
  }

  .el-main {
    padding: 0 20px;
    overflow: auto;
  }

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

  .excellent-score {
    color: #67c23a;
    font-weight: bold;
  }

  .good-score {
    color: #409eff;
    font-weight: bold;
  }

  .average-score {
    color: #e6a23c;
    font-weight: bold;
  }

  .pass-score {
    color: #909399;
    font-weight: bold;
  }

  .fail-score {
    color: #f56c6c;
    font-weight: bold;
  }
}
</style>
