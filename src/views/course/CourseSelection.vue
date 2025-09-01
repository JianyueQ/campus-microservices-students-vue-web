<template>
  <div class="course-selection">
    <!-- 表单筛选区域 -->
    <el-form :inline="true" label-width="80px" v-show="showSearch">
      <el-form-item label="课程名称">
        <el-input
            v-model="queryParams.name"
            clearable
            placeholder="请输入课程名称"
            @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="课程类型">
        <el-select
            v-model="queryParams.courseType"
            placeholder="请选择课程类型"
            clearable
            style="width: 150px;"
        >
          <el-option label="选修" :value="2"></el-option>
          <el-option label="公选" :value="3"></el-option>
        </el-select>
      </el-form-item>
      <el-form-item label="学期">
        <el-input
            v-model="queryParams.semester"
            clearable
            placeholder="请输入学期"
            style="width: 150px;"
        />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleQuery" :icon="Search">搜索</el-button>
        <el-button @click="resetQuery" :icon="Refresh">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 操作按钮区域 -->
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button
            type="primary"
            @click="batchSelection"
            :disabled="multipleSelection.length === 0"
            :icon="Edit"
        >
          批量选取
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
            type="warning"
            @click="deselectAll"
            :icon="Delete"
        >
          取消全部
        </el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button
            type="primary"
            @click="toggleDrawer"
            :icon="View"
        >
          已选课程
        </el-button>
      </el-col>
      <el-col :span="1.5" :offset="15">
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
      <el-table-column type="selection" width="55" align="center"/>
      <el-table-column label="序号" align="center" type="index" width="70"/>
      <el-table-column label="课程名称" align="center" prop="name" min-width="150"/>
      <el-table-column label="课程编码" align="center" prop="courseCode" width="120"/>
      <el-table-column label="授课教师" align="center" prop="teacherName" width="100"/>
      <el-table-column label="学期" align="center" prop="semester" width="120"/>
      <el-table-column label="课程类型" align="center" prop="courseType" width="100">
        <template #default="scope">
          <el-tag :type="getCourseTypeTag(scope.row.courseType)">
            {{ getCourseTypeName(scope.row.courseType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="考核方式" align="center" prop="assessmentType" width="100">
        <template #default="scope">
          {{ getAssessmentTypeName(scope.row.assessmentType) }}
        </template>
      </el-table-column>
      <el-table-column label="选课人数" align="center" width="120">
        <template #default="scope">
          {{ scope.row.currentStudentCount }} / {{ scope.row.maxStudentCount }}
        </template>
      </el-table-column>
      <el-table-column label="上课时间地点" align="center" prop="scheduleInfo" min-width="150"/>
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="200">
        <template #default="scope">
          <el-button
              v-if="!scope.row.selected"
              link
              type="success"
              :icon="Plus"
              @click="selectCourse(scope.row)"
          >
            选课
          </el-button>
          <el-button
              v-else
              link
              type="danger"
              :icon="Delete"
              @click="deselectCourse(scope.row)"
          >
            取消
          </el-button>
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

    <!-- 已选课程侧边栏 -->
    <el-drawer
        v-model="drawerVisible"
        title="已选课程"
        direction="rtl"
        size="40%"
    >
      <el-table
          v-loading="drawerLoading"
          :data="selectedCourses"
          style="width: 100%"
      >
        <el-table-column label="课程名称" prop="courseName" min-width="120"/>
        <el-table-column label="授课教师" prop="teacherName" width="100"/>
        <el-table-column label="学期" prop="semester" width="120"/>
        <el-table-column label="选课时间" width="160">
          <template #default="scope">
            {{ formatDateTime(scope.row.selectionTime) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="80">
          <template #default="scope">
            <el-button
                size="small"
                type="danger"
                @click="deselectCourse(scope.row)"
            >
              取消
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <template #footer>
        <div style="text-align: center">
          <el-button @click="drawerVisible = false">关闭</el-button>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup>
import {onMounted, reactive, ref} from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {Delete, Edit, Plus, Refresh, Search, View} from "@element-plus/icons-vue"
import {
  deselectCoursesService,
  getAvailableCoursesService,
  getCourseStudentCountService,
  getSelectedCoursesService,
  selectCourseService
} from "@/api/course.js"

const showSearch = ref(true)
const loading = ref(true)
const drawerLoading = ref(false)
const tableData = ref([])
const selectedCourses = ref([])
const total = ref(0)
const multipleSelection = ref([])
const drawerVisible = ref(false)

// 查询参数
const queryParams = reactive({
  name: '',
  courseType: '',
  semester: '',
  pageNum: 1,
  pageSize: 10
})

// 切换搜索区域显示状态
const toggleSearch = () => {
  showSearch.value = !showSearch.value
}

// 课程类型映射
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

// 课程类型标签类型
const getCourseTypeTag = (type) => {
  switch (type) {
    case 1:
      return 'primary'   // 必修用蓝色
    case 2:
      return 'success'   // 选修用绿色
    case 3:
      return 'warning'   // 公选用橙色
    default:
      return ''
  }
}

// 考核方式映射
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

// 格式化日期时间
const formatDateTime = (dateTimeStr) => {
  if (!dateTimeStr) return '-'
  return dateTimeStr.replace('T', ' ')
}

// 查询处理
const handleQuery = () => {
  queryParams.pageNum = 1
  getAvailableCourses()
}

// 重置查询
const resetQuery = () => {
  Object.assign(queryParams, {
    name: '',
    courseType: '',
    semester: '',
    pageNum: 1,
    pageSize: 10
  })
  handleQuery()
}

// 刷新数据
const refreshData = () => {
  loading.value = true
  setTimeout(() => {
    getAvailableCourses()
    loading.value = false
  }, 1000)
}

// 获取可选课程列表
const getAvailableCourses = async () => {
  loading.value = true
  try {
    const res = await getAvailableCoursesService(queryParams)
    tableData.value = res.data.records || []
    total.value = res.data.total || 0

    // 获取课程人数信息
    const courseIds = tableData.value.map(course => course.id)
    await getCourseStudentCounts(courseIds)
  } catch (error) {
    console.error('获取可选课程列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 获取已选课程列表
const getSelectedCourses = async () => {
  drawerLoading.value = true
  try {
    const res = await getSelectedCoursesService()
    selectedCourses.value = res.data || []
  } catch (error) {
    console.error('获取已选课程列表失败:', error)
  } finally {
    drawerLoading.value = false
  }
}

// 获取课程人数信息的方法
const getCourseStudentCounts = async (courseIds) => {
  if (!courseIds || courseIds.length === 0) return

  try {
    const res = await getCourseStudentCountService(courseIds)
    const countMap = {}
    res.data.forEach(item => {
      countMap[item.id] = {
        maxStudentCount: item.maxStudentCount,
        currentStudentCount: item.currentStudentCount
      }
    })

    // 更新表格数据中的课程人数信息
    tableData.value.forEach(course => {
      if (countMap[course.id]) {
        course.maxStudentCount = countMap[course.id].maxStudentCount
        course.currentStudentCount = countMap[course.id].currentStudentCount
      }
    })
  } catch (error) {
    console.error('获取课程人数信息失败:', error)
  }
}

// 分页处理
const handleSizeChange = (val) => {
  queryParams.pageSize = val
  getAvailableCourses()
}

const handleCurrentChange = (val) => {
  queryParams.pageNum = val
  getAvailableCourses()
}

// 表格选择处理
const handleSelectionChange = (selection) => {
  multipleSelection.value = selection
}

// 批量选课
const batchSelection = async () => {
  if (multipleSelection.value.length === 0) {
    ElMessage.warning('请先选择要选课的课程')
    return
  }

  try {
    const courseIds = multipleSelection.value.map(item => item.id)
    await selectCourseService({courseIds})
    ElMessage.success('批量选课成功')
    await getAvailableCourses()
    if (drawerVisible.value) {
      await getSelectedCourses()
    }
    multipleSelection.value = []
  } catch (error) {
    console.error('批量选课失败:', error)
  }
}

// 选课
const selectCourse = async (row) => {
  try {
    await selectCourseService({courseIds: [row.id]})
    ElMessage.success('选课成功')
    await getAvailableCourses()
    if (drawerVisible.value) {
      await getSelectedCourses()
    }
  } catch (error) {
    console.error('选课失败:', error)
  }
}

// 取消选课
const deselectCourse = async (row) => {
  try {
    await deselectCoursesService({
      ids: [row.id],
      courseIds: [row.courseId]
    })
    ElMessage.success('取消选课成功')
    await getAvailableCourses()
    if (drawerVisible.value) {
      await getSelectedCourses()
    }
  } catch (error) {
    console.error('取消选课失败:', error)
  }
}

// 取消全部课程
const deselectAll = async () => {
  try {
    // 先获取最新的已选课程列表
    await getSelectedCourses();

    if (selectedCourses.value.length === 0) {
      ElMessage.warning('暂无已选课程')
      return
    }

    await ElMessageBox.confirm('确定要取消所有已选课程吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })

    const ids = selectedCourses.value.map(item => item.id)
    const courseIds = selectedCourses.value.map(item => item.courseId)
    // await deselectCoursesService({
    //   ids: ids,
    //   courseIds: courseIds
    // })
    await deselectCoursesService({
      ids: ids,
      courseIds: courseIds
    }, true) // 传递true以跳过全局错误处理
    ElMessage.success('已取消全部课程')
    await getAvailableCourses()
    if (drawerVisible.value) {
      await getSelectedCourses()
    }
  } catch (error) {
    if (error !== 'cancel') {
      // 检查是否是特定的错误消息
      if (error && error.msg && error.msg.includes('课程不在规定时间内')) {
        ElMessage.error('全部课程中有课程不在规定时间内，无法取消')
      } else {
        ElMessage.error(error.msg || '取消全部课程失败')
      }
      console.error('取消全部课程失败:', error)
    }
  }
}


// 显示/隐藏侧边栏
const toggleDrawer = () => {
  drawerVisible.value = !drawerVisible.value
  if (drawerVisible.value) {
    getSelectedCourses()
  }
}

// 初始化加载数据
onMounted(() => {
  getAvailableCourses()
})
</script>

<style lang="scss" scoped>
.course-selection {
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

  .bold-label {
    font-weight: bold;
    font-size: 16px;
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
