<template>
  <div class="attendance-management">
    <!-- 左侧树形菜单 -->
    <el-aside ref="asideRef" :width="asideWidth">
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
      <el-row :gutter="10" class="mb8">
        <el-col :span="1.5" :offset="22">
          <el-tooltip content="刷新" placement="top">
            <el-button :icon="Refresh" circle @click="refreshData"></el-button>
          </el-tooltip>
        </el-col>
        <el-col :span="1.5">
          <el-tooltip :content="showSearch ? '隐藏' : '显示'" placement="top">
            <el-button :icon="Search" circle @click="toggleSearch"></el-button>
          </el-tooltip>
        </el-col>
      </el-row>

      <!-- 数据表格区域 -->
      <el-tabs v-model="activeTab" @tab-change="handleTabChange">
        <el-tab-pane label="进行中的考勤" name="ongoing">
          <el-table v-loading="loading" :data="ongoingAttendanceData" ref="ongoingTableRef">
            <el-table-column label="序号" align="center" type="index" width="60"/>
            <el-table-column label="课程名称" align="center" prop="courseName"/>
            <el-table-column label="教师姓名" align="center" prop="teacherName"/>
            <el-table-column label="考勤类型" align="center" prop="attendanceType">
              <template #default="scope">
                <el-tag v-if="scope.row.attendanceType === 1">普通考勤</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 2" type="warning">请假</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 3" type="success">补签</el-tag>
                <span v-else>未知</span>
              </template>
            </el-table-column>
            <el-table-column label="签到方式" align="center" prop="signInType">
              <template #default="scope">
                <el-tag v-if="scope.row.signInType === 1">位置签到</el-tag>
                <el-tag v-else-if="scope.row.signInType === 3" type="success">密码签到</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="剩余时间" align="center" prop="remainingTime">
              <template #default="scope">
                <el-tag :type="getRemainingTimeTagType(scope.row)">
                  {{ formatRemainingTime(scope.row) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" align="center" width="280">
              <template #default="scope">
                <el-button
                    link
                    type="primary"
                    :icon="View"
                    @click="handleAttendance(scope.row)"
                    :disabled="scope.row.signInStatus !== 3"
                    :loading="signInLoading[scope.row.id]"
                >
                  {{ scope.row.signInStatus !== 3 ? '已签到' : '签到' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
        <el-tab-pane label="历史考勤记录" name="history">
          <el-table v-loading="loading" :data="historyAttendanceData" ref="historyTableRef">
            <el-table-column label="序号" align="center" type="index" width="60"/>
            <el-table-column label="课程名称" align="center" prop="courseName"/>
            <el-table-column label="教师姓名" align="center" prop="teacherName"/>
            <el-table-column label="考勤类型" align="center" prop="attendanceType">
              <template #default="scope">
                <el-tag v-if="scope.row.attendanceType === 1">普通考勤</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 2" type="warning">请假</el-tag>
                <el-tag v-else-if="scope.row.attendanceType === 3" type="success">补签</el-tag>
                <span v-else>未知</span>
              </template>
            </el-table-column>
            <el-table-column label="签到方式" align="center" prop="signInType">
              <template #default="scope">
                <el-tag v-if="scope.row.signInType === 1">位置签到</el-tag>
                <el-tag v-else-if="scope.row.signInType === 3" type="success">密码签到</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="状态" align="center" prop="status">
              <template #default="scope">
                <el-tag v-if="scope.row.status === 1" type="success">进行中</el-tag>
                <el-tag v-else-if="scope.row.status === 2" type="danger">已结束</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="签到情况" align="center" prop="signInStatus">
              <template #default="scope">
                <el-tag v-if="scope.row.signInStatus === 1" type="success">已签到</el-tag>
                <el-tag v-else-if="scope.row.signInStatus === 2" type="danger">迟到</el-tag>
                <el-tag v-else-if="scope.row.signInStatus === 3" type="danger">未签到</el-tag>
                <el-tag v-else-if="scope.row.signInStatus === 4" type="danger">请假</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
      <!-- 分页区域 -->
      <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
          :page-size="queryParams.pageSize"
          :current-page="queryParams.pageNum"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          class="el-pagination"
      />
    </el-main>

    <el-dialog v-model="mapDialogVisible" title="位置签到" width="600px" @opened="initMap">
      <div style="text-align: center; margin-bottom: 20px;">
        <p>经度: {{ userLongitude }}</p>
        <p>纬度: {{ userLatitude }}</p>
      </div>
      <div id="map-container" style="width: 100%; height: 400px;"></div>
      <template #footer>
    <span class="dialog-footer">
      <el-button @click="mapDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="confirmLocationSignIn">确认签到</el-button>
    </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import {nextTick, onMounted, onUnmounted, reactive, ref, watch} from 'vue'
import {Refresh, Search, View} from '@element-plus/icons-vue'
import {
  getAttendanceInitiateListService,
  getAttendanceRemainingTimeService,
  getCourseListService,
  signInService
} from '@/api/attendance.js'
import {useRoute} from "vue-router";
import {ElMessage, ElMessageBox} from "element-plus";

// 当前激活的标签页
const activeTab = ref('ongoing')

// 课程数据
const courseData = ref([])

// 课程树配置
const courseProps = {
  children: 'children',
  label: 'name'
}

// 查询参数
const queryParams = reactive({
  courseId: null,
  status: '',
  pageNum: 1,
  pageSize: 10
})

// 控制搜索区域显示/隐藏
const showSearch = ref(true)

// 表格相关数据
const loading = ref(false)
const ongoingAttendanceData = ref([])
const historyAttendanceData = ref([])
const total = ref(0)

const initiateForm = reactive({
  courseId: null,
  courseName: '',
  attendanceType: 1,
  duration: 1,
  longitude: null,  // 添加经度字段
  latitude: null,    // 添加纬度字段
  signInType: 1,
})

const position = reactive({
  longitude: null,
  latitude: null,
})

const geolocationInstance = ref(null)

// 搜索关键词
const searchCourse = ref('')
const asideWidth = ref('200px') // 初始宽度
const isResizing = ref(false)
const startX = ref(0)
const startWidth = ref(0)

// 获取元素引用
const asideRef = ref(null)
const mainRef = ref(null)
const courseTreeRef = ref(null)
const ongoingTableRef = ref(null)
const historyTableRef = ref(null)

const initiateFormRef = ref(null)


// 切换搜索区域显示状态
const toggleSearch = () => {
  showSearch.value = !showSearch.value;
};

// 处理课程树节点点击
const handleCourseClick = async (data) => {
  queryParams.courseId = data.id;
  initiateForm.courseId = data.id;
  initiateForm.courseName = data.name;

  queryParams.pageNum = 1;
  await loadData();
}

// 处理标签页切换
const handleTabChange = () => {
  queryParams.pageNum = 1;
  loadData();
}

// 处理分页大小变化
const handleSizeChange = (val) => {
  queryParams.pageSize = val;
  loadData();
}

// 处理当前页变化
const handleCurrentChange = (val) => {
  queryParams.pageNum = val;
  loadData();
}

// 刷新数据
const refreshData = () => {
  loading.value = true;
  loadData();
}


// 加载数据
const loadData = async () => {
  if (!queryParams.courseId) {
    return;
  }
  try {
    loading.value = true;
    if (activeTab.value === 'ongoing') {
      // 加载进行中的考勤列表
      const res = await getAttendanceInitiateListService({
        courseId: queryParams.courseId,
        status: 1, // 进行中
        pageNum: queryParams.pageNum,
        pageSize: queryParams.pageSize
      });
      ongoingAttendanceData.value = res.data.records || [];
      total.value = res.data.total || 0;


      // 如果有进行中的考勤，启动定时器
      if (ongoingAttendanceData.value.length > 0) {

        startTimer();
        // 使用nextTick确保DOM更新后再启动考勤定时器
        await nextTick(() => {
          startCourseTimer();
        });
      } else {

        stopAllTimers();
      }
    } else if (activeTab.value === 'history') {
      // 加载历史考勤列表
      const res = await getAttendanceInitiateListService({
        courseId: queryParams.courseId,
        status: 2, // 已结束
        pageNum: queryParams.pageNum,
        pageSize: queryParams.pageSize
      });
      historyAttendanceData.value = res.data.records || [];
      total.value = res.data.total || 0;

      // 停止定时器
      stopAllTimers();
    }
  } catch (error) {
    console.error('加载考勤数据失败:', error);
  } finally {
    setTimeout(() => {
      loading.value = false;
    }, 500);
  }
}

// 树节点过滤方法
const filterNode = (value, data) => {
  if (!value) return true;
  return data.name.includes(value);
}

// 处理课程搜索
const filterCourse = () => {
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


// 加载课程树形结构数据
const loadTreeData = async () => {
  try {
    const res = await getCourseListService();
    if (res.data) {
      courseData.value = res.data.map(course => ({
        id: course.id,
        name: course.name,
        children: []
      }));

      // 如果有课程数据，默认选择第一个课程
      if (courseData.value.length > 0) {
        queryParams.courseId = courseData.value[0].id;
        initiateForm.courseId = courseData.value[0].id;
        initiateForm.courseName = courseData.value[0].name;

        // 加载选中课程的考勤数据
        await loadData();
      }
    }
  } catch (error) {
    console.error('加载课程数据失败:', error);
  }
}

const attendanceTimers = ref({}) // 存储每个考勤项的定时器
// 添加一个存储原始剩余时间的对象
const originalRemainingTimes = ref({})
const timer = ref(null) // 添加定时器引用
// 计算剩余时间的标签类型
const getRemainingTimeTagType = (row) => {
  // 如果没有remainingTime属性或者为null，则显示info色
  if (row.remainingTime === undefined || row.remainingTime === null) return 'info';
  // 如果是时间字符串格式 HH:MM:SS
  if (typeof row.remainingTime === 'string') {
    const timeParts = row.remainingTime.split(':');
    const totalSeconds = parseInt(timeParts[0]) * 3600 + parseInt(timeParts[1]) * 60 + parseInt(timeParts[2]);
    if (totalSeconds <= 0) return 'danger';
    if (totalSeconds < 300) return 'warning'; // 少于5分钟显示警告色
    return 'success';
  }

  // 如果是数字格式（秒数）
  if (row.remainingTime <= 0) return 'danger';
  if (row.remainingTime < 300) return 'warning'; // 少于5分钟显示警告色
  return 'success';
};

// 格式化剩余时间显示
const formatRemainingTime = (row) => {
  // 如果没有remainingTime属性或者为null，则显示计算中
  if (row.remainingTime === undefined || row.remainingTime === null) return '计算中...';

  // 如果是时间字符串格式 HH:MM:SS，直接返回
  if (typeof row.remainingTime === 'string') {
    // 检查是否为 "00:00:00" 格式
    if (row.remainingTime === "00:00:00") return '已结束';
    return row.remainingTime;
  }

  // 如果是数字格式（秒数），转换为 HH:MM:SS 格式
  const remainingSeconds = row.remainingTime;
  if (remainingSeconds <= 0) return '已结束';

  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
};

// 获取课程剩余时间
const fetchCourseRemainingTime = async (courseId) => {
  try {
    const res = await getAttendanceRemainingTimeService(courseId);
    console.log('获取课程剩余时间成功，课程ID:', courseId, '完整响应:', res);
    if (res.data && res.data.remainingTime !== undefined) {
      // 解析服务器返回的时间字符串为秒数
      const timeParts = res.data.remainingTime.split(':');
      const totalSeconds = parseInt(timeParts[0]) * 3600 + parseInt(timeParts[1]) * 60 + parseInt(timeParts[2]);

      // 为所有进行中的考勤项设置原始剩余时间和开始时间
      ongoingAttendanceData.value.forEach(item => {
        // 保存原始剩余时间
        originalRemainingTimes.value[item.id] = {
          seconds: totalSeconds,
          fetchedAt: Date.now()
        };
        // 设置当前显示的剩余时间
        item.remainingTime = totalSeconds;
      });

      // 触发视图更新
      if (ongoingAttendanceData.value.length > 0) {
        ongoingAttendanceData.value = [...ongoingAttendanceData.value];
      }
    } else {
      console.log('响应中没有找到 remainingTime 字段');
    }
  } catch (error) {
    console.error('获取课程剩余时间失败，课程ID:', courseId, error);
  }
};

// 为当前课程启动定时器获取剩余时间
const startCourseTimer = () => {
  // 清除已存在的考勤定时器
  Object.values(attendanceTimers.value).forEach(timer => clearInterval(timer));
  attendanceTimers.value = {};

  if (queryParams.courseId) {
    // 立即获取一次剩余时间
    fetchCourseRemainingTime(queryParams.courseId);

    // 每30秒更新一次剩余时间（避免频繁请求）
    attendanceTimers.value[queryParams.courseId] = setInterval(() => {
      fetchCourseRemainingTime(queryParams.courseId);
    }, 30000);
  }
};
// 启动定时器更新倒计时
const startTimer = () => {
  // 先清除已存在的定时器
  if (timer.value) {
    clearInterval(timer.value);
  }

  // 每秒更新一次倒计时
  timer.value = setInterval(() => {
    // 根据原始剩余时间和经过的时间计算当前剩余时间
    const now = Date.now();
    ongoingAttendanceData.value.forEach(item => {
      const original = originalRemainingTimes.value[item.id];
      if (original) {
        const elapsedSeconds = Math.floor((now - original.fetchedAt) / 1000);
        item.remainingTime = Math.max(0, original.seconds - elapsedSeconds);
      }
    });

    // 触发视图更新
    ongoingAttendanceData.value = [...ongoingAttendanceData.value];
  }, 1000);
};


// 停止所有定时器
const stopAllTimers = () => {
  // 停止主定时器
  if (timer.value) {
    clearInterval(timer.value);
    timer.value = null;
  }

  // 停止所有考勤定时器
  Object.values(attendanceTimers.value).forEach(timer => clearInterval(timer));
  attendanceTimers.value = {};
};


const recordTimer = ref(null) // 添加定时器引用

// 停止定时器
const stopRecordTimer = () => {
  if (recordTimer.value) {
    clearInterval(recordTimer.value)
    recordTimer.value = null
  }
}


const route = useRoute() // 获取当前路由信息
// 处理WebSocket消息
const handleWebSocketMessage = (event) => {
  try {
    const message = typeof event === 'string' ? JSON.parse(event) : event;
    // 检查消息类型是否为attendance_start且当前路由为/attendance
    if (message.type === 'attendance_start' && route.path === '/attendance') {
      // 如果当前显示的是进行中的考勤，则刷新数据
      if (activeTab.value === 'ongoing') {
        loadData()
      }
    }
  } catch (e) {
    console.error('解析WebSocket消息失败:', e)
  }
}

// 签到弹窗相关
const currentAttendance = ref({})
const signInForm = reactive({
  attendanceId: null,
  courseId: null,
  status: 1, // 默认已签到
  longitude: null,
  latitude: null,
  password: '',
  signInStatus: historyAttendanceData.signInStatus,
})
// 密码输入相关
const passwordInput = ref('')
const passwordError = ref(false)

// 添加地图相关引用
const mapInstance = ref(null)
const markerInstance = ref(null)

// 添加地图弹窗相关变量
const mapDialogVisible = ref(false)
const userLongitude = ref(null)
const userLatitude = ref(null)

// 添加位置签到加载状态
const signInLoading = ref({})
// 处理签到
const handleAttendance = (row) => {
  currentAttendance.value = row;
  signInForm.attendanceId = row.id;
  signInForm.courseId = queryParams.courseId;

  // 根据签到方式显示不同的弹窗
  if (row.signInType === 1) {
    // 位置签到
    handleLocationSignIn(row);
  } else if (row.signInType === 3) {
    // 密码签到
    handlePasswordSignIn();
  }
}

// 处理位置签到
const handleLocationSignIn = async (row) => {
  // 确保row参数存在
  if (!row) {
    console.error('Row parameter is missing');
    return;
  }

  try {
    // 设置当前行的签到加载状态
    signInLoading.value = { ...signInLoading.value, [row.id]: true };

    // 使用高德地图API获取高精度位置
    if (typeof window.AMap === 'undefined') {
      ElMessage.error('地图服务未加载，请刷新页面重试');
      // 取消当前行的签到加载状态
      signInLoading.value = { ...signInLoading.value, [row.id]: false };
      return;
    }

    // 创建定位对象以获取高精度位置
    const geolocation = new window.AMap.Geolocation({
      enableHighAccuracy: true,         // 启用高精度定位
      timeout: 10000,                   // 增加超时时间以获得更准确的位置
      showButton: false,
      showMarker: false,
      showCircle: false,
      panToLocation: false,
      zoomToAccuracy: false
    });

    // 获取当前位置
    geolocation.getCurrentPosition((status, result) => {
      // 取消当前行的签到加载状态
      signInLoading.value = { ...signInLoading.value, [row.id]: false };

      if (status === 'complete') {
        signInForm.longitude = result.position.lng;
        signInForm.latitude = result.position.lat;
        userLongitude.value = result.position.lng;
        userLatitude.value = result.position.lat;

        // 显示地图弹窗
        mapDialogVisible.value = true;
      } else {
        // 如果高德地图定位失败，回退到浏览器原生定位
        if (navigator.geolocation) {
          // 重新设置当前行的签到加载状态
          signInLoading.value = { ...signInLoading.value, [row.id]: true };

          navigator.geolocation.getCurrentPosition(
              (position) => {
                // 取消当前行的签到加载状态
                signInLoading.value = { ...signInLoading.value, [row.id]: false };

                signInForm.longitude = position.coords.longitude;
                signInForm.latitude = position.coords.latitude;
                userLongitude.value = position.coords.longitude;
                userLatitude.value = position.coords.latitude;

                // 显示地图弹窗
                mapDialogVisible.value = true;
              },
              (error) => {
                // 取消当前行的签到加载状态
                signInLoading.value = { ...signInLoading.value, [row.id]: false };

                console.error('获取位置失败:', error);
                ElMessageBox.alert('无法获取当前位置，请确保已开启定位权限', '定位失败', {
                  type: 'error'
                });
              },
              {
                enableHighAccuracy: true, // 尽可能获取高精度位置
                timeout: 10000,
                maximumAge: 0
              }
          );
        } else {
          // 取消当前行的签到加载状态
          signInLoading.value = { ...signInLoading.value, [row.id]: false };

          ElMessageBox.alert('浏览器不支持地理定位功能', '定位失败', {
            type: 'error'
          });
        }
      }
    });
  } catch (error) {
    // 取消当前行的签到加载状态
    if (row && row.id) {
      signInLoading.value = { ...signInLoading.value, [row.id]: false };
    }

    console.error('定位过程中发生错误:', error);
    ElMessageBox.alert('定位过程中发生错误，请重试', '定位失败', {
      type: 'error'
    });
  }
}

// 确认位置签到
const confirmLocationSignIn = async () => {
  mapDialogVisible.value = false;
  // 调用签到接口
  await submitSignIn(1); // 1 表示位置签到
}

// 初始化地图
const initMap = () => {
  // 确保DOM已更新
  nextTick(() => {
    if (window.AMap && userLongitude.value && userLatitude.value) {
      createMap();
    }
  });
}

// 创建地图
const createMap = () => {
  if (userLongitude.value && userLatitude.value) {
    // 先清空容器
    const container = document.getElementById('map-container');
    if (container) {
      container.innerHTML = '';
    }

    const map = new window.AMap.Map('map-container', {
      zoom: 17, // 更高的缩放级别
      center: [userLongitude.value, userLatitude.value],
      resizeEnable: true
    });

    // 添加标记
    const marker = new window.AMap.Marker({
      position: [userLongitude.value, userLatitude.value],
      title: '您的位置'
    });

    map.add(marker);

    // 添加定位控件
    window.AMap.plugin(['AMap.Geolocation'], () => {
      const geolocation = new window.AMap.Geolocation({
        enableHighAccuracy: true,
        timeout: 10000,
        showButton: true,
        showMarker: false,
        showCircle: true,
        panToLocation: true,
        zoomToAccuracy: true
      });

      map.addControl(geolocation);
    });

    mapInstance.value = map;
    markerInstance.value = marker;
  }
}
// 处理密码签到
const handlePasswordSignIn = () => {
  passwordInput.value = '';
  passwordError.value = false;
  ElMessageBox.prompt('请输入签到密码', '密码签到', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    inputType: 'password',
    inputPlaceholder: '请输入6位数字密码',
    inputPattern: /^\d{6}$/,
    inputErrorMessage: '密码必须是6位数字',
    beforeClose: async (action, instance, done) => {
      if (action === 'confirm') {
        instance.confirmButtonLoading = true;
        try {
          signInForm.password = instance.inputValue;
          await submitSignIn(3); // 3 表示密码签到
          done();
        } catch (error) {
          instance.confirmButtonLoading = false;
        }
      } else {
        done();
      }
    }
  }).catch(() => {
    // 用户取消操作
  });
}

// 提交签到
const submitSignIn = async (signInType) => {
  try {
    const requestData = {
      attendanceInitiateId: signInForm.attendanceId,
      courseId: signInForm.courseId,
      status: 1, // 已签到
      signInType: signInType,
      signInStatus: signInForm.signInStatus
    };

    // 根据签到类型添加额外参数
    if (signInType === 1) {
      // 位置签到
      requestData.longitude = signInForm.longitude;
      requestData.latitude = signInForm.latitude;
    } else if (signInType === 3) {
      // 密码签到
      requestData.signInPassword = signInForm.password;
    }

    const res = await signInService(requestData);

    if (res.code === 1) {
      ElMessage.success('签到成功');
      await loadData(); // 重新加载数据
      return true;
    } else {
      ElMessage.error(res.msg || '签到失败');
      return false;
    }
  } catch (error) {
    return false;
  }
}

// 页面销毁时
onUnmounted(() => {
  //清除定时器
  stopAllTimers();
  // 移除事件监听器
  window.removeEventListener('websocketMessage', handleWebSocketMessage);
});
// 在组件卸载时停止定时器
onUnmounted(() => {
  stopRecordTimer()
})
// 页面初始化
onMounted(() => {
  // 加载树形结构数据
  loadTreeData();
  // 默认加载进行中的考勤数据
  loadData();
  // 监听自定义事件
  window.addEventListener('websocketMessage', (event) => {
    handleWebSocketMessage(event.detail);
  });
})
// 监听搜索关键词变化，实现即时过滤
watch(searchCourse, (val) => {
  courseTreeRef.value.filter(val);
});


</script>


<style lang="scss" scoped>
.attendance-management {
  display: flex;

  .el-aside {
    .tree-container {
      overflow-y: auto;
      height: calc(100vh - 120px);
    }

    .el-tree {
      background-color: #f5f5f5;
    }
  }

  .el-main {
    flex: 1;
    padding: 20px;

    .search-form {
      margin-bottom: 20px;

      .el-form-item {
        margin-bottom: 10px;
      }
    }

    .mb8 {
      margin-bottom: 12px;
    }
  }

  // 数字键盘样式
  .number-keyboard {
    width: 100%;
    margin-top: 10px;

    .keyboard-row {
      display: flex;
      justify-content: center;
      margin-bottom: 8px;

      .number-button {
        width: 60px;
        height: 60px;
        margin: 0 5px;
        font-size: 18px;
        font-weight: bold;
      }
    }
  }

  // === 分隔线样式 ===
  .resize-handle {
    width: 10px;
    cursor: col-resize;
    position: relative;
    z-index: 10;
    margin: 10px;
    border-left: 1px solid #999;
    background-size: 100% 4px;
    background-position: center;
    background-repeat: repeat-y;
  }

  .custom-tree-node {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 14px;
    padding-right: 8px;
  }

  .el-table {
    margin-top: 10px;
  }

  .el-pagination {
    margin-top: 20px;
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
}

// 学生网格布局样式
.student-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 20px;
  padding: 20px 0;
}

.student-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 15px 10px;
  border-radius: 8px;
  background-color: #f8f9fa;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  cursor: pointer;

  &:hover {
    background-color: #e9ecef;
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
  }

  .el-avatar {
    margin-bottom: 10px;
  }

  .student-name {
    font-size: 14px;
    font-weight: 500;
    margin-bottom: 8px;
    text-align: center;
  }

  .student-status {
    .el-tag {
      font-size: 12px;
    }
  }

  .status-dropdown {
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    background-color: white;
    border-radius: 4px;
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    z-index: 100;
    padding: 5px 0;
    min-width: 80px;

    .dropdown-item {
      padding: 8px 12px;
      cursor: pointer;
      text-align: center;

      &:hover {
        background-color: #f5f7fa;
      }

      .el-tag {
        cursor: pointer;
      }
    }
  }
}
</style>
