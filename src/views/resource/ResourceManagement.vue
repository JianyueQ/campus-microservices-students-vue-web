<template>
  <div class="resource-management">
    <div class="layout-container">
      <!-- 左侧课程树 -->
      <el-aside ref="asideRef" :width="asideWidth" class="course-aside">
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

      <!-- 右侧资源展示区域 -->
      <div class="main-content">
        <!-- 操作栏 -->
        <div class="action-bar">
          <el-button :icon="Refresh" @click="loadResourceList">刷新</el-button>
        </div>

        <!-- 课程信息展示 -->
        <div class="course-info" v-if="currentCourse">
          <el-tag type="primary">当前课程: {{ currentCourse.name }}</el-tag>
        </div>

        <!-- 路径导航 -->
        <div class="breadcrumb">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item>
              <el-link @click="navigateTo(-1)">根目录</el-link>
            </el-breadcrumb-item>
            <el-breadcrumb-item v-for="(folder, index) in breadcrumb" :key="index">
              <el-link @click="navigateTo(index)">{{ folder.title }}</el-link>
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>

        <!-- 资源展示区域 -->
        <div class="resource-container">
          <div v-if="resourceList.length === 0" class="empty-container">
            <el-empty description="暂无资源"/>
          </div>
          <div v-else class="resource-grid">
            <!-- 文件夹 -->
            <div
                v-for="resource in resourceList"
                :key="resource.id"
                class="resource-item"
                @dblclick="handleResourceClick(resource)"
            >
              <div class="resource-icon">
                <el-icon v-if="resource.resourceType === 5" :size="48" color="#409EFF">
                  <Folder/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 1" :size="48" color="#67C23A">
                  <Document/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 2" :size="48" color="#E6A23C">
                  <VideoCamera/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 3" :size="48" color="#F56C6C">
                  <Document/>
                </el-icon>
                <el-icon v-else-if="resource.resourceType === 4" :size="48" color="#909399">
                  <Link/>
                </el-icon>
                <el-icon v-else :size="48" color="#67C23A">
                  <Document/>
                </el-icon>
              </div>
              <div class="resource-info">
                <div class="resource-title" :title="resource.title">
                  {{ resource.title }}
                </div>
                <div class="resource-meta">
                  <span v-if="resource.resourceType !== 5">{{ getResourceTypeName(resource.resourceType) }}</span>
                  <span v-if="resource.downloadCount !== null">下载: {{ resource.downloadCount }}</span>
                  <span v-if="resource.resourceType !== 5 && resource.fileNames">{{
                      getFileName(resource.fileNames)
                    }}</span>
                  <span v-if="resource.resourceType !== 5 && resource.fileSizes">{{
                      formatFileSize(resource.fileSizes)
                    }}</span>
                  <span>{{ formatDate(resource.createTime) }}</span>
                </div>
              </div>
              <div class="resource-actions">
                <el-dropdown @command="handleResourceAction">
                  <el-button link>
                    <el-icon>
                      <More/>
                    </el-icon>
                  </el-button>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item
                          v-if="resource.resourceType !== 5"
                          :command="{action: 'download', data: resource}"
                      >
                        下载
                      </el-dropdown-item>
                      <el-dropdown-item
                          v-if="resource.resourceType !== 5"
                          :command="{action: 'preview', data: resource}"
                      >
                        预览
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>


  </div>
</template>

<script setup>
import {nextTick, onMounted, reactive, ref, watch} from 'vue'
import {ElMessage, ElMessageBox} from 'element-plus'
import {Document, Folder, Link, More, Refresh, Search, VideoCamera} from '@element-plus/icons-vue'
import {getCourseListService, getResourceListService} from '@/api/resource.js'

// 数据相关
const resourceList = ref([])
const breadcrumb = ref([])
const currentPath = ref([])
const currentCourse = ref(null)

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

// 表单引用
const folderFormRef = ref()
const uploadFormRef = ref()
const renameFormRef = ref()

// 对话框控制
const folderDialogVisible = ref(false)
const uploadDialogVisible = ref(false)
const renameDialogVisible = ref(false)


// 获取资源类型名称
const getResourceTypeName = (type) => {
  const types = {
    1: '课件',
    2: '视频',
    3: '文档',
    4: '链接',
    5: '文件夹'
  }
  return types[type] || '未知'
}

// 获取文件名
const getFileName = (fileNames) => {
  if (!fileNames) return ''
  const names = fileNames.split(',')
  return names.length > 0 ? names[0] : ''
}

// 格式化文件大小
const formatFileSize = (fileSize) => {
  if (!fileSize) return ''

  const size = parseInt(fileSize)
  if (isNaN(size)) return ''

  if (size < 1024) {
    return size + ' B'
  } else if (size < 1024 * 1024) {
    return (size / 1024).toFixed(2) + ' KB'
  } else if (size < 1024 * 1024 * 1024) {
    return (size / (1024 * 1024)).toFixed(2) + ' MB'
  } else {
    return (size / (1024 * 1024 * 1024)).toFixed(2) + ' GB'
  }
}

// 文件夹表单
const folderForm = reactive({
  title: '',
  description: '',
  parentId: null
})

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const date = new Date(dateString)
  return `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`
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

      // 默认加载第一个课程的资源
      if (courseData.value.length > 0) {
        await nextTick(() => {
          const firstCourse = courseData.value[0]
          currentCourse.value = firstCourse
          handleCourseClick(firstCourse)
        })
      }
    }
  } catch (error) {
    console.error('加载课程数据失败:', error)
  }
}

// 处理课程点击
const handleCourseClick = (course) => {
  currentCourse.value = course
  // 重置路径导航
  currentPath.value = []
  breadcrumb.value = []
  // 加载该课程下的资源
  loadResourceList()
}

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true
  return data.name.includes(value)
}

// 处理课程搜索
const filterCourse = () => {
  // 实际过滤已经在watch中处理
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

// 加载资源列表
const loadResourceList = async () => {
  // 如果没有选择课程，则不加载资源
  if (!currentCourse.value) {
    resourceList.value = []
    return
  }

  try {
    const parentId = currentPath.value.length > 0
        ? currentPath.value[currentPath.value.length - 1].id
        : null

    const params = {
      parentId: parentId,
      courseId: currentCourse.value.id
    }

    const res = await getResourceListService(params)

    resourceList.value = res.data || []
    updateFolderOptions()
  } catch (error) {
    console.error('加载资源列表失败:', error)
  }
}

// 处理资源点击
const handleResourceClick = (resource) => {
  if (resource.resourceType === 5) {
    // 如果是文件夹，进入该文件夹
    currentPath.value.push({
      id: resource.id,
      title: resource.title
    })
    breadcrumb.value = [...currentPath.value]
    loadResourceList()
  } else {
    // 如果是文件，执行预览操作
    handlePreviewResource(resource)
  }
}

// 路径导航
const navigateTo = (index) => {
  if (index === -1) {
    // 返回根目录
    currentPath.value = []
    breadcrumb.value = []
  } else {
    // 返回指定层级
    currentPath.value = currentPath.value.slice(0, index + 1)
    breadcrumb.value = breadcrumb.value.slice(0, index + 1)
  }
  loadResourceList()
}

// 处理资源操作
const handleResourceAction = ({action, data}) => {
  switch (action) {
    case 'rename':
      handleRenameResource(data)
      break
    case 'delete':
      handleDeleteResource(data)
      break
    case 'download':
      handleDownloadResource(data)
      break
    case 'preview':
      handlePreviewResource(data)
      break
  }
}

// 下载资源
const handleDownloadResource = (resource) => {
  // 这里可以实现下载逻辑，例如打开新窗口下载文件
  if (resource.fileUrls) {
    const urls = resource.fileUrls.split(',')
    urls.forEach(url => {
      window.open(url, '_blank')
    })
  }
  ElMessage.info('开始下载文件')
}


// 预览资源
const handlePreviewResource = (resource) => {
  if (!resource.fileUrls) {
    ElMessage.warning('该资源无法预览')
    return
  }

  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  // 获取第一个文件进行预览
  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知文件'

  // 根据文件类型进行不同的预览处理
  const fileExtension = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase()

  // 可直接在浏览器中预览的文件类型
  const previewableExtensions = ['pdf', 'jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp', 'txt']

  // 视频文件类型
  const videoExtensions = ['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm']

  // 音频文件类型
  const audioExtensions = ['mp3', 'wav', 'ogg', 'aac']

  if (previewableExtensions.includes(fileExtension)) {
    // 对于图片文件，创建一个弹窗预览
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExtension)) {
      previewImage(resource)
    } else {
      // PDF 和文本文件可以直接在新窗口打开预览
      window.open(fileUrl, '_blank')
    }
  } else if (videoExtensions.includes(fileExtension)) {
    // 视频文件创建视频播放器预览
    previewVideo(resource)
  } else if (audioExtensions.includes(fileExtension)) {
    // 音频文件创建音频播放器预览
    previewAudio(resource)
  } else {
    // 其他类型文件提示用户是否需要下载
    ElMessageBox.confirm(
        '该文件类型不支持在线预览，是否下载文件？',
        '文件下载',
        {
          confirmButtonText: '下载',
          cancelButtonText: '取消',
          type: 'info',
        }
    ).then(() => {
      // 用户确认下载后执行下载操作
      handleDownloadResource(resource)
    }).catch(() => {
      // 用户取消操作
      ElMessage.info('已取消下载')
    })
  }
}

// 预览视频文件
const previewVideo = (resource) => {
  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知视频文件'

  // 创建弹窗预览视频
  ElMessageBox({
    title: '视频预览: ' + fileName,
    message: `
      <div style="text-align: center;">
        <video controls style="width: 100%; max-width: 800px; max-height: 600px;">
          <source src="${fileUrl}" type="video/mp4">
          您的浏览器不支持视频播放。
        </video>
      </div>
    `,
    dangerouslyUseHTMLString: true,
    showCancelButton: false,
    showConfirmButton: true,
    confirmButtonText: '关闭',
    customClass: 'video-preview-dialog'
  })
}

// 预览音频文件
const previewAudio = (resource) => {
  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知音频文件'

  // 创建弹窗预览音频
  ElMessageBox({
    title: '音频预览: ' + fileName,
    message: `
      <div style="text-align: center;">
        <audio controls style="width: 100%;">
          <source src="${fileUrl}" type="audio/mpeg">
          您的浏览器不支持音频播放。
        </audio>
      </div>
    `,
    dangerouslyUseHTMLString: true,
    showCancelButton: false,
    showConfirmButton: true,
    confirmButtonText: '关闭'
  })
}

// 预览图片文件
const previewImage = (resource) => {
  const fileUrls = resource.fileUrls.split(',')
  const fileNames = resource.fileNames ? resource.fileNames.split(',') : []

  const fileUrl = fileUrls[0]
  const fileName = fileNames.length > 0 ? fileNames[0] : '未知图片文件'

  // 创建弹窗预览图片
  ElMessageBox({
    title: '图片预览: ' + fileName,
    message: `
      <div style="text-align: center;">
        <img src="${fileUrl}" style="max-width: 100%; max-height: 200px; object-fit: contain;" />
      </div>
    `,
    dangerouslyUseHTMLString: true,
    showCancelButton: false,
    showConfirmButton: true,
    confirmButtonText: '关闭',
    customClass: 'image-preview-dialog'
  })
}

// 监听搜索关键词变化，实现即时过滤
watch(searchCourse, (val) => {
  courseTreeRef.value?.filter(val)
})

// 初始化
onMounted(() => {
  loadTreeData()
})
</script>

<style lang="scss" scoped>
.resource-management {
  padding: 20px;
  background-color: #f5f5f5;
  min-height: calc(100vh - 120px);

  .layout-container {
    display: flex;
    height: calc(100vh - 160px);

    .course-aside {
      .tree-container {
        overflow-y: auto;
        height: 100%;
        background-color: white;
        padding: 15px;
        border-radius: 4px;
        box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
      }

      .el-tree {
        background-color: #f5f5f5;
      }
    }

    .resize-handle {
      width: 10px;
      cursor: col-resize;
      position: relative;
      z-index: 10;
      margin: 0 10px;
      border-left: 1px solid #999;
      background-size: 100% 4px;
      background-position: center;
      background-repeat: repeat-y;
    }

    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;

      .course-info {
        margin-bottom: 15px;
      }
    }
  }
}

.action-bar {
  margin-bottom: 20px;

  .el-button {
    margin-right: 10px;
  }
}

.breadcrumb {
  margin-bottom: 20px;
  padding: 15px;
  background-color: white;
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.resource-container {
  flex: 1;
  overflow-y: auto;

  .empty-container {
    background-color: white;
    border-radius: 4px;
    padding: 50px 0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  }

  .resource-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 20px;
  }

  .resource-item {
    position: relative;
    display: flex;
    flex-direction: column;
    background-color: white;
    border-radius: 8px;
    padding: 20px;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
    transition: all 0.3s ease;
    cursor: pointer;

    &:hover {
      transform: translateY(-4px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }

    .resource-icon {
      display: flex;
      justify-content: center;
      align-items: center;
      margin-bottom: 15px;
    }

    .resource-info {
      flex: 1;

      .resource-title {
        font-size: 14px;
        font-weight: 500;
        margin-bottom: 10px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .resource-meta {
        font-size: 12px;
        color: #999;

        span {
          display: block;
          margin-bottom: 4px;

          &:last-child {
            margin-bottom: 0;
          }
        }
      }
    }

    .resource-actions {
      position: absolute;
      top: 10px;
      right: 10px;
    }
  }
}

.dialog-footer {
  text-align: right;
}

// === 树形控件样式优化：去除背景区分度 ===
.el-tree-node__content {
  background-color: transparent !important;
  transition: none !important;
}

.el-tree-node__content:hover {
  background-color: transparent !important;
}

.el-tree-node__content.is-current {
  background-color: transparent !important;
}

.el-tree-node__expand-icon {
  color: #666;
}

.el-tree-node__label {
  color: #333;
}
</style>
<style>.video-preview-dialog {
  width: 80% !important;
  max-width: 900px !important;
}

.video-preview-dialog .el-message-box__content {
  padding: 20px 0;
}

.video-preview-dialog .el-message-box__message {
  overflow: hidden;
}

.image-preview-dialog {
  width: 80% !important;
  max-width: 800px !important;
}

.image-preview-dialog .el-message-box__content {
  padding: 20px 0;
}

.image-preview-dialog .el-message-box__message {
  overflow: hidden;
}

.image-preview-dialog .el-message-box__message img {
  max-width: 100%;
  max-height: 60vh;
  object-fit: contain;
}
</style>
