<template>
  <div class="app-container">
    <el-row :gutter="20">
      <el-col :span="8" :xs="24">
        <el-card class="box-card">
          <template v-slot:header>
            <div class="clearfix">
              <span>个人信息</span>
            </div>
          </template>
          <div class="user-info">
            <div class="avatar-container">
              <userAvatar/>
            </div>
            <ul class="list-group list-group-striped">
              <li class="list-group-item">
                <div>
                  <el-icon>
                    <user/>
                  </el-icon>
                  真实姓名
                </div>
                <div class="pull-right">{{ userData.realName }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon>
                    <phone/>
                  </el-icon>
                  手机号码
                </div>
                <div class="pull-right">{{ userData.phone }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon>
                    <Message/>
                  </el-icon>
                  邮箱
                </div>
                <div class="pull-right">{{ userData.email }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon><StarFilled /></el-icon>
                  学号
                </div>
                <div class="pull-right">{{ userData.studentVO.studentNo }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon><School /></el-icon>
                  学院
                </div>
                <div class="pull-right">{{ userData.studentVO.collegeName }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon><School /></el-icon>
                  专业
                </div>
                <div class="pull-right">{{ userData.studentVO.majorName }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon><School /></el-icon>
                  班级
                </div>
                <div class="pull-right">{{ userData.studentVO.className }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon><Promotion /></el-icon>
                  年级
                </div>
                <div class="pull-right">{{ userData.studentVO.grade }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon><Reading /></el-icon>
                  学历
                </div>
                <div class="pull-right">{{ userData.studentVO.educationLevel }}</div>
              </li>
              <li class="list-group-item">
                <div>
                  <el-icon><Loading /></el-icon>
                  学籍状态
                </div>
                <div class="pull-right">
                  <el-tag :type="getStatusType(userData.studentVO.status)">
                    {{ getStatusName(userData.studentVO.status) }}
                  </el-tag>
                </div>
              </li>
            </ul>
          </div>
        </el-card>
      </el-col>
      <el-col :span="16" :xs="24">
        <el-card>
          <template v-slot:header>
            <div class="clearfix">
              <span>基本资料</span>
            </div>
          </template>
          <el-tabs v-model="selectedTab">
            <el-tab-pane label="基本资料" name="userinfo">
              <userInfo :user="UserInfo"/>
            </el-tab-pane>
            <el-tab-pane label="修改密码" name="resetPwd">
              <UserResetPassword/>
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>
<script setup>
import UserInfo from "@/views/userIndex/UserInfo.vue";
import {computed, ref} from "vue";
import {useRoute} from "vue-router";
import UserResetPassword from "@/views/userIndex/UserResetPassword.vue";
import {Loading, Message, Phone, Promotion, Reading, School, StarFilled, User} from "@element-plus/icons-vue";
import {useUserInfoStore} from '@/stores/user';
import UserAvatar from "@/views/userIndex/UserAvatar.vue";
import {userInfoService} from "@/api/user.js";

const selectedTab = ref("userinfo")
const route = useRoute()
const store = useUserInfoStore();


const userData = ref({
  realName: '',
  phone: '',
  email: '',
  avatar: '',
  gender: '',
  status: '',
  userType: '',
  studentVO: {
    studentNo: '',
    collegeName: '',
    majorName: '',
    className: '',
    enrollmentYear: undefined,
    grade: '',
    educationLevel: undefined,
    status: 1
  },
})
const roleMap = {
  1: '学生'
};
//处理学历
const educationLevelMap = {
  //学历层次（1:专科, 2:本科, 3:研究生）
  1: '专科',
  2: '本科',
  3: '研究生'
}
// 获取状态标签类型
const getStatusType = (status) => {
  switch (status) {
    case 0:
      return 'info'; // 灰色
    case 1:
      return 'success'; // 绿色
    case 2:
      return 'danger'; // 红色
    default:
      return '';
  }
};
//处理学籍状态
const getStatusName = (status) => {
  //学籍状态（1:在读, 2:休学, 3:退学, 4:毕业）
  switch (status) {
    case 1:
      return '在读';
    case 2:
      return '休学';
    case 3:
      return '退学';
    case 4:
      return '毕业';
    default:
      return '未知状态';
  }
}

//获取用户信息
const getUserInfo = async () => {
  const result = await userInfoService();
  const roleName = computed(() => {
    return roleMap[result.data.userType] || '未知角色';
  });
  const educationLevelName = computed(() => {
    return educationLevelMap[result.data.studentVO.educationLevel] || '未知学历';
  });
  userData.value = {
    realName: result.data.realName,
    phone: result.data.phone,
    email: result.data.email,
    avatar: result.data.avatar,
    gender: result.data.gender,
    status: result.data.status,
    userType: roleName,
    studentVO: {
      studentNo: result.data.studentVO.studentNo,
      collegeName: result.data.studentVO.collegeName,
      majorName: result.data.studentVO.majorName,
      className: result.data.studentVO.className,
      enrollmentYear: result.data.studentVO.enrollmentYear,
      grade: result.data.studentVO.grade,
      educationLevel: educationLevelName,
      status: result.data.studentVO.status,
    },
  }
  useUserInfoStore().setInfo(result.data);
}
getUserInfo();

</script>

<style scoped lang="scss">
.app-container {
  .box-card {
    .user-info {
      .avatar-container {
        display: flex;
        justify-content: center;
        margin-bottom: 20px;
        position: relative;
      }

      .list-group {
        list-style: none; // 移除项目符号
        padding: 0; // 移除默认内边距

        .list-group-item {
          display: flex;
          align-items: center;
          justify-content: space-between; // 左右对齐
          padding: 10px 0;
          border-bottom: 1px solid #f0f0f0;

          &:last-child {
            border-bottom: none;
          }

          .el-icon {
            margin-right: 1px;
            color: #999;
          }

          .label {
            flex: 1;
            color: #999;
            font-size: 14px;
          }

          .value {
            flex: 1;
            text-align: right;
            font-size: 16px;
          }
        }
      }
    }
  }
}
</style>
