<template>
  <main :class="token ? 'app-page' : 'login-page'">
    <section v-if="!token" class="login-shell">
      <div class="login-hero">
        <div class="login-badge">ORDER ADMIN</div>
        <h1>后台管理</h1>
        <p>品牌产品展示、用户绑定与订单处理的一体化管理平台</p>
      </div>
      <el-form class="login-card" @submit.prevent>
        <h2>欢迎登录</h2>
        <p class="login-subtitle">请输入管理员账号继续</p>
        <el-form-item>
          <el-input v-model="loginForm.username" size="large" placeholder="账号" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="loginForm.password" size="large" type="password" placeholder="密码" show-password />
        </el-form-item>
        <el-button class="login-button" size="large" type="primary" @click="login">登录后台</el-button>
      </el-form>
    </section>

    <section v-else class="app-shell">
      <aside class="sidebar">
        <div class="sidebar-brand">
          <div class="brand-mark">管</div>
          <div>
            <h1>后台管理</h1>
            <p>Product Order</p>
          </div>
        </div>
        <el-menu class="side-menu" :default-active="activeTab" @select="activeTab = String($event)">
          <el-menu-item v-for="item in navItems" :key="item.name" :index="item.name">
            <span>{{ item.label }}</span>
          </el-menu-item>
        </el-menu>
      </aside>

      <section class="workspace">
        <header class="content-topbar">
          <div>
            <h2>{{ activeNavTitle }}</h2>
            <p>管理品牌产品、客户绑定与订单处理</p>
          </div>
          <el-button plain @click="logout">退出登录</el-button>
        </header>

        <div class="content-card">
          <section v-show="activeTab === 'brands'">
          <el-card>
            <template #header>新增品牌</template>
            <el-form class="inline-edit-form" :inline="true">
              <div class="inline-fields">
                <el-form-item label="名称"><el-input v-model="brandForm.name" /></el-form-item>
                <el-form-item label="简介"><el-input v-model="brandForm.description" /></el-form-item>
              </div>
              <el-button class="inline-save-button" type="primary" @click="saveBrand">保存</el-button>
            </el-form>
          </el-card>
          <el-table :data="brands" border>
            <el-table-column prop="name" label="品牌" />
            <el-table-column prop="description" label="简介" />
            <el-table-column prop="status" label="状态" width="100" />
            <el-table-column label="操作" width="180">
              <template #default="{ row }">
                <el-button size="small" @click="toggleBrand(row)">{{ row.status === 'enabled' ? '停用' : '启用' }}</el-button>
                <el-button size="small" type="danger" @click="removeBrand(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          </section>

          <section v-show="activeTab === 'categories'">
          <el-card>
            <template #header>新增分类</template>
            <el-form class="inline-edit-form" :inline="true">
              <div class="inline-fields">
                <el-form-item label="品牌"><el-select v-model="categoryForm.brandId" class="w180"><el-option v-for="b in brands" :key="b.id" :label="b.name" :value="b.id" /></el-select></el-form-item>
                <el-form-item label="名称"><el-input v-model="categoryForm.name" /></el-form-item>
                <el-form-item label="排序"><el-input-number v-model="categoryForm.sortOrder" /></el-form-item>
              </div>
              <el-button class="inline-save-button" type="primary" @click="saveCategory">保存</el-button>
            </el-form>
          </el-card>
          <el-table :data="categories" border>
            <el-table-column prop="name" label="分类" />
            <el-table-column prop="brandId" label="品牌 ID" />
            <el-table-column prop="sortOrder" label="排序" width="100" />
            <el-table-column label="操作" width="120"><template #default="{ row }"><el-button size="small" type="danger" @click="removeCategory(row.id)">删除</el-button></template></el-table-column>
          </el-table>
          </section>

          <section v-show="activeTab === 'products'">
          <div class="table-toolbar">
            <div class="toolbar-filters">
              <span>品牌筛选</span>
              <el-select v-model="productBrandFilter" class="w180" clearable placeholder="全部品牌">
                <el-option v-for="b in brands" :key="b.id" :label="b.name" :value="b.id" />
              </el-select>
            </div>
            <el-button type="primary" @click="openCreateProduct">新增产品</el-button>
          </div>
          <el-table :data="filteredProducts" border>
            <el-table-column prop="name" label="产品" />
            <el-table-column prop="status" label="状态" width="100" />
            <el-table-column label="主图" width="120">
              <template #default="{ row }">
                <img v-if="row.mainImageUrl" class="table-image" :src="row.mainImageUrl" alt="产品主图" />
              </template>
            </el-table-column>
            <el-table-column label="规格" min-width="260">
              <template #default="{ row }">
                <div v-if="row.skus?.length" class="spec-list">
                  <div v-for="sku in row.skus" :key="sku.id" class="spec-line">
                    <span class="spec-name">{{ sku.specName }}</span>
                    <span class="spec-price">{{ formatSkuPrice(sku) }}</span>
                    <span class="spec-stock">库存 {{ Number(sku.stock || 0) }} 件</span>
                  </div>
                </div>
                <span v-else class="muted-text">暂无规格</span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="160"><template #default="{ row }"><el-button size="small" @click="openEditProduct(row.id)">编辑</el-button><el-button size="small" type="danger" @click="removeProduct(row.id)">删除</el-button></template></el-table-column>
          </el-table>
          </section>

          <section v-show="activeTab === 'users'">
          <el-card>
            <template #header>客户手机号预绑定</template>
            <el-form class="inline-edit-form" :inline="true">
              <div class="inline-fields">
                <el-form-item label="手机号">
                  <el-input v-model="phoneBindForm.phone" class="w180" placeholder="请输入手机号" />
                </el-form-item>
                <el-form-item label="品牌">
                  <el-select v-model="phoneBindForm.brandId" class="w180" placeholder="请选择品牌">
                    <el-option v-for="b in brands" :key="b.id" :label="b.name" :value="b.id" />
                  </el-select>
                </el-form-item>
              </div>
              <el-button class="inline-save-button" type="primary" @click="bindUserByPhone">预绑定</el-button>
            </el-form>
            <div class="form-tip">先录入客户手机号并指定品牌。客户在小程序授权手机号后，会自动匹配到对应品牌。</div>
          </el-card>
          <el-table :data="users" border>
            <el-table-column prop="openid" label="微信标识" min-width="180" />
            <el-table-column prop="nickname" label="昵称" />
            <el-table-column prop="phone" label="手机号" />
            <el-table-column label="绑定状态" width="120">
              <template #default="{ row }">
                <el-tag :type="row.brandId ? 'success' : 'warning'">{{ row.brandId ? '已绑定' : '未绑定' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="所属品牌" min-width="160">
              <template #default="{ row }">{{ getBrandName(row.brandId) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="280">
              <template #default="{ row }">
                <template v-if="row.brandId">
                  <el-button size="small" type="danger" plain @click="unbindUser(row.id)">解除绑定</el-button>
                </template>
                <template v-else>
                  <el-select v-model="rowBindBrandIds[row.id]" class="w180" placeholder="选择品牌"><el-option v-for="b in brands" :key="b.id" :label="b.name" :value="b.id" /></el-select>
                  <el-button size="small" type="primary" @click="bindUser(row.id)">绑定</el-button>
                </template>
              </template>
            </el-table-column>
          </el-table>
          </section>

          <section v-show="activeTab === 'orders'">
          <el-table :data="orders" border>
            <el-table-column prop="orderNo" label="订单号" />
            <el-table-column prop="brandId" label="品牌 ID" />
            <el-table-column prop="totalAmount" label="金额（分）" />
            <el-table-column prop="status" label="状态" />
            <el-table-column prop="createdAt" label="下单时间" />
            <el-table-column label="操作" width="180"><template #default="{ row }"><el-button size="small" @click="showOrder(row.id)">详情</el-button><el-button size="small" type="primary" @click="processOrder(row.id)">已处理</el-button></template></el-table-column>
          </el-table>
          </section>
        </div>
      </section>
    </section>

    <el-dialog v-model="orderDialogVisible" title="订单详情" width="720px">
      <pre>{{ selectedOrder }}</pre>
    </el-dialog>

    <el-dialog v-model="productDialogVisible" :title="productForm.id ? '编辑产品' : '新增产品'" width="860px">
      <el-form label-width="90px">
        <el-row :gutter="12">
          <el-col :span="8"><el-form-item label="品牌"><el-select v-model="productForm.brandId" class="full" @change="selectDefaultCategory"><el-option v-for="b in brands" :key="b.id" :label="b.name" :value="b.id" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="分类"><el-select v-model="productForm.categoryId" class="full"><el-option v-for="c in filteredCategories" :key="c.id" :label="c.name" :value="c.id" /></el-select></el-form-item></el-col>
          <el-col :span="8"><el-form-item label="状态"><el-select v-model="productForm.status" class="full"><el-option label="上架" value="on" /><el-option label="下架" value="off" /></el-select></el-form-item></el-col>
        </el-row>
        <el-form-item label="名称"><el-input v-model="productForm.name" /></el-form-item>
        <el-form-item label="主图">
          <el-upload
            v-model:file-list="mainImageFileList"
            action="/api/admin/upload"
            :headers="uploadHeaders"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            list-type="picture-card"
            :limit="1"
            :on-success="handleMainImageSuccess"
            :on-error="handleUploadError"
            :on-remove="handleMainImageRemove"
            :before-upload="beforeImageUpload"
          >
            <span>上传主图</span>
          </el-upload>
        </el-form-item>
        <el-form-item label="详情图">
          <el-upload
            v-model:file-list="detailImageFileList"
            action="/api/admin/upload"
            :headers="uploadHeaders"
            accept=".jpg,.jpeg,.png,.webp,.gif"
            list-type="picture-card"
            multiple
            :limit="6"
            :on-success="handleDetailImageSuccess"
            :on-error="handleUploadError"
            :on-exceed="handleDetailImageExceed"
            :on-remove="handleDetailImageRemove"
            :before-upload="beforeImageUpload"
          >
            <span>上传详情图</span>
          </el-upload>
          <div class="form-tip">最多上传 6 张，建议展示产品细节、规格、包装等图片。</div>
        </el-form-item>
        <el-form-item label="描述"><el-input v-model="productForm.description" type="textarea" /></el-form-item>
        <el-form-item label="规格">
          <div class="sku-list">
            <div class="sku-head">
              <span>单位名称</span>
              <span>价格（元）</span>
              <span>库存（件）</span>
              <span>操作</span>
            </div>
            <div v-for="(sku, index) in productForm.skus" :key="index" class="sku-row">
              <el-input v-model="sku.specName" placeholder="如 箱、捆、瓶、盒" />
              <el-input-number v-model="sku.priceYuan" :min="0" :precision="2" :step="1" class="full" />
              <el-input-number v-model="sku.stock" :min="0" :step="1" :precision="0" class="full" />
              <el-button @click="productForm.skus.splice(index, 1)">删除</el-button>
            </div>
            <div class="form-tip">单位名称是客户下单时选择的售卖单位，例如“箱”“捆”“瓶”“盒”。容量、口味、包装等规格说明请写在产品描述中。</div>
            <el-button @click="productForm.skus.push({ specName: '箱', priceYuan: 0, stock: 0 })">新增规格</el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="productDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveProduct">保存产品</el-button>
      </template>
    </el-dialog>
  </main>
</template>

<script setup lang="ts">
import axios from 'axios';
import { ElMessage, ElMessageBox } from 'element-plus';
import { computed, onMounted, reactive, ref, watch } from 'vue';

type Row = Record<string, any>;
type UploadFile = { name: string; url?: string; response?: { url: string } };
type UploadError = Error & { status?: number; method?: string; url?: string };

const token = ref(localStorage.getItem('admin_token') || '');
const activeTab = ref('brands');
const navItems = [
  { name: 'brands', label: '品牌管理' },
  { name: 'categories', label: '分类管理' },
  { name: 'products', label: '产品管理' },
  { name: 'users', label: '用户绑定' },
  { name: 'orders', label: '订单管理' },
];
const loginForm = reactive({ username: 'admin', password: 'Admin@123456' });
const brandForm = reactive({ name: '', logoUrl: '', description: '', status: 'enabled' });
const categoryForm = reactive({ brandId: '', name: '', sortOrder: 0 });
const productForm = reactive({
  id: '',
  brandId: '',
  categoryId: '',
  name: '',
  mainImageUrl: '',
  description: '',
  status: 'off',
  skus: [{ specName: '箱', priceYuan: 0, stock: 0 }],
});
const detailImageUrls = ref<string[]>([]);
const mainImageFileList = ref<UploadFile[]>([]);
const detailImageFileList = ref<UploadFile[]>([]);
const rowBindBrandIds = reactive<Record<string, string>>({});
const phoneBindForm = reactive({ phone: '', brandId: '' });
const productBrandFilter = ref('');
const brands = ref<Row[]>([]);
const categories = ref<Row[]>([]);
const products = ref<Row[]>([]);
const users = ref<Row[]>([]);
const orders = ref<Row[]>([]);
const selectedOrder = ref<Row | null>(null);
const orderDialogVisible = ref(false);
const productDialogVisible = ref(false);

const api = computed(() => axios.create({
  baseURL: '/api',
  headers: token.value ? { Authorization: `Bearer ${token.value}` } : {},
}));
const uploadHeaders = computed(() => token.value ? { Authorization: `Bearer ${token.value}` } : {});
const filteredCategories = computed(() => categories.value.filter(category => category.brandId === productForm.brandId));
const filteredProducts = computed(() => productBrandFilter.value
  ? products.value.filter(product => product.brandId === productBrandFilter.value)
  : products.value);
const activeNavTitle = computed(() => navItems.find(item => item.name === activeTab.value)?.label || '后台管理');

async function login() {
  const { data } = await api.value.post('/admin/login', loginForm);
  token.value = data.token;
  localStorage.setItem('admin_token', data.token);
  await loadAll();
}

function logout() {
  token.value = '';
  localStorage.removeItem('admin_token');
}

async function loadAll() {
  if (!token.value) return;
  const [brandRes, categoryRes, productRes, userRes, orderRes] = await Promise.all([
    api.value.get('/admin/brands'),
    api.value.get('/admin/categories'),
    api.value.get('/admin/products'),
    api.value.get('/admin/wx-users'),
    api.value.get('/admin/orders'),
  ]);
  brands.value = brandRes.data;
  categories.value = categoryRes.data;
  products.value = productRes.data;
  users.value = userRes.data;
  orders.value = orderRes.data;
  if (!phoneBindForm.brandId) phoneBindForm.brandId = brands.value[0]?.id || '';
}

async function saveBrand() {
  await api.value.post('/admin/brands', brandForm);
  Object.assign(brandForm, { name: '', logoUrl: '', description: '', status: 'enabled' });
  await loadAll();
}

async function toggleBrand(row: Row) {
  await api.value.put(`/admin/brands/${row.id}`, { status: row.status === 'enabled' ? 'disabled' : 'enabled' });
  await loadAll();
}

async function removeBrand(id: string) {
  await api.value.delete(`/admin/brands/${id}`);
  await loadAll();
}

async function saveCategory() {
  await api.value.post('/admin/categories', categoryForm);
  Object.assign(categoryForm, { brandId: '', name: '', sortOrder: 0 });
  await loadAll();
}

async function removeCategory(id: string) {
  await api.value.delete(`/admin/categories/${id}`);
  await loadAll();
}

function resetProductForm() {
  Object.assign(productForm, {
    id: '',
    brandId: '',
    categoryId: '',
    name: '',
    mainImageUrl: '',
    description: '',
    status: 'off',
    skus: [{ specName: '箱', priceYuan: 0, stock: 0 }],
  });
  detailImageUrls.value = [];
  mainImageFileList.value = [];
  detailImageFileList.value = [];
}

function openCreateProduct() {
  resetProductForm();
  productForm.brandId = brands.value[0]?.id || '';
  selectDefaultCategory();
  productDialogVisible.value = true;
}

function selectDefaultCategory() {
  const firstCategory = categories.value.find(category => category.brandId === productForm.brandId);
  productForm.categoryId = firstCategory?.id || '';
}

async function saveProduct() {
  const errors = validateProductForm();
  if (errors.length) {
    await ElMessageBox.alert(errors.join('\n'), '请完善产品信息', {
      type: 'warning',
      confirmButtonText: '知道了',
    });
    return;
  }
  const payload = {
    ...productForm,
    skus: productForm.skus.map(sku => ({
      specName: sku.specName.trim(),
      price: Math.round(Number(sku.priceYuan) * 100),
      stock: Number(sku.stock),
    })),
    images: detailImageUrls.value.map((url, sortOrder) => ({ url, sortOrder })),
  };
  if (productForm.id) {
    await api.value.put(`/admin/products/${productForm.id}`, payload);
  } else {
    const { id: _ignoredId, ...createPayload } = payload;
    await api.value.post('/admin/products', createPayload);
  }
  resetProductForm();
  productDialogVisible.value = false;
  await loadAll();
}

function validateProductForm() {
  const errors: string[] = [];
  if (!productForm.brandId) errors.push('请选择所属品牌');
  if (!productForm.categoryId) errors.push('请选择所属分类');
  if (!productForm.name.trim()) errors.push('请填写产品名称');
  if (!productForm.mainImageUrl) errors.push('请上传产品主图');
  if (detailImageUrls.value.length === 0) errors.push('请至少上传 1 张详情图');
  if (detailImageUrls.value.length > 6) errors.push('详情图最多上传 6 张');
  if (!productForm.description.trim()) errors.push('请填写产品描述');
  const validSkus = productForm.skus.filter(sku => sku.specName.trim());
  if (validSkus.length === 0) {
    errors.push('请至少填写 1 个售卖单位');
  }
  productForm.skus.forEach((sku, index) => {
    if (!sku.specName.trim()) errors.push(`第 ${index + 1} 个售卖单位：请填写单位名称`);
    if (!Number.isFinite(Number(sku.priceYuan)) || Number(sku.priceYuan) <= 0) errors.push(`第 ${index + 1} 个售卖单位：价格必须大于 0，单位为元`);
    if (!Number.isInteger(sku.stock) || sku.stock < 0) errors.push(`第 ${index + 1} 个售卖单位：库存不能小于 0`);
  });
  return errors;
}

async function openEditProduct(id: string) {
  const { data } = await api.value.get(`/admin/products/${id}`);
  const skus = data.skus?.length
    ? data.skus.map((sku: Row) => ({ ...sku, priceYuan: Number(sku.price || 0) / 100 }))
    : [{ specName: '箱', priceYuan: 0, stock: 0 }];
  Object.assign(productForm, { ...data, skus });
  detailImageUrls.value = (data.images || []).map((item: Row) => item.url);
  mainImageFileList.value = productForm.mainImageUrl ? [{ name: '主图', url: productForm.mainImageUrl }] : [];
  detailImageFileList.value = detailImageUrls.value.map((url, index) => ({ name: `详情图 ${index + 1}`, url }));
  productDialogVisible.value = true;
}

function formatSkuPrice(sku: Row) {
  const price = Number(sku.price || 0) / 100;
  return `¥${price.toFixed(2)}`;
}

function getBrandName(brandId?: string) {
  if (!brandId) return '未绑定';
  return brands.value.find(brand => brand.id === brandId)?.name || '未知品牌';
}

async function removeProduct(id: string) {
  await api.value.delete(`/admin/products/${id}`);
  await loadAll();
}

function beforeImageUpload(file: File) {
  const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  const allowedExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  const lowerName = file.name.toLowerCase();
  const isSupportedImage = allowedMimes.has(file.type) && allowedExts.some(ext => lowerName.endsWith(ext));
  const isLt5M = file.size / 1024 / 1024 < 5;
  if (!isSupportedImage) {
    ElMessageBox.alert('仅支持 jpg、png、webp、gif 图片，请重新选择文件。', '图片格式不支持', {
      type: 'warning',
      confirmButtonText: '知道了',
    });
    return false;
  }
  if (!isLt5M) {
    ElMessageBox.alert('单张图片不能超过 5MB，请压缩后再上传。', '图片过大', {
      type: 'warning',
      confirmButtonText: '知道了',
    });
    return false;
  }
  return true;
}

function handleMainImageSuccess(response: { url: string }) {
  if (!response.url) {
    handleUploadError(new Error('上传接口未返回图片地址'));
    return;
  }
  productForm.mainImageUrl = response.url;
  mainImageFileList.value = [{ name: '主图', url: response.url }];
  ElMessage.success('主图上传成功');
}

function handleMainImageRemove() {
  productForm.mainImageUrl = '';
  mainImageFileList.value = [];
}

function handleDetailImageSuccess(response: { url: string }) {
  if (!response.url) {
    handleUploadError(new Error('上传接口未返回图片地址'));
    return;
  }
  if (detailImageUrls.value.length >= 6) {
    ElMessage.warning('详情图最多上传 6 张');
    return;
  }
  detailImageUrls.value.push(response.url);
  ElMessage.success('详情图上传成功');
}

function handleDetailImageRemove(file: UploadFile) {
  const url = file.url || file.response?.url;
  detailImageUrls.value = detailImageUrls.value.filter(item => item !== url);
}

function handleDetailImageExceed() {
  ElMessageBox.alert('详情图最多上传 6 张，请先删除不需要的图片后再上传。', '图片数量超限', {
    type: 'warning',
    confirmButtonText: '知道了',
  });
}

function handleUploadError(error: UploadError) {
  const message = parseUploadErrorMessage(error);
  ElMessageBox.alert(message, '图片上传失败', {
    type: 'error',
    confirmButtonText: '知道了',
  });
}

function parseUploadErrorMessage(error: UploadError) {
  try {
    const parsed = JSON.parse(error.message);
    if (parsed?.message) return parsed.message;
  } catch {
    // Element Plus 把后端响应放在 error.message，非 JSON 时直接展示兜底文案。
  }
  return error.message || '图片上传失败，请稍后重试';
}

async function bindUser(id: string) {
  const brandId = rowBindBrandIds[id];
  if (!brandId) {
    ElMessage.warning('请先选择品牌');
    return;
  }
  await api.value.post(`/admin/wx-users/${id}/bind`, { brandId });
  delete rowBindBrandIds[id];
  ElMessage.success('绑定成功');
  await loadAll();
}

async function bindUserByPhone() {
  const phone = phoneBindForm.phone.trim();
  if (!/^1\d{10}$/.test(phone)) {
    ElMessage.warning('请输入正确的手机号');
    return;
  }
  if (!phoneBindForm.brandId) {
    ElMessage.warning('请选择品牌');
    return;
  }
  await api.value.post('/admin/wx-users/bind-phone', {
    phone,
    brandId: phoneBindForm.brandId,
  });
  phoneBindForm.phone = '';
  ElMessage.success('手机号绑定成功');
  await loadAll();
}

async function unbindUser(id: string) {
  await api.value.post(`/admin/wx-users/${id}/unbind`);
  ElMessage.success('已解除绑定');
  await loadAll();
}

async function processOrder(id: string) {
  await api.value.post(`/admin/orders/${id}/process`);
  await loadAll();
}

async function showOrder(id: string) {
  const { data } = await api.value.get(`/admin/orders/${id}`);
  selectedOrder.value = data;
  orderDialogVisible.value = true;
}

watch(activeTab, loadAll);
onMounted(loadAll);
</script>

<style scoped>
:global(html),
:global(body),
:global(#app) {
  width: 100%;
  min-height: 100%;
  margin: 0;
}

:global(body) {
  overflow-x: hidden;
}

:global(body:has(.app-page)) {
  overflow: hidden;
}

.login-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at 18% 20%, rgb(59 130 246 / 30%), transparent 30%),
    radial-gradient(circle at 88% 12%, rgb(14 165 233 / 22%), transparent 28%),
    linear-gradient(135deg, #0f172a 0%, #1e3a8a 52%, #0f172a 100%);
}

.login-shell {
  display: grid;
  grid-template-columns: minmax(320px, 1fr) 420px;
  gap: 56px;
  align-items: center;
  width: min(1120px, calc(100% - 48px));
  min-height: 100vh;
  margin: 0 auto;
}

.login-hero {
  color: #fff;
}

.login-badge {
  display: inline-flex;
  margin-bottom: 22px;
  padding: 8px 14px;
  color: #bfdbfe;
  background: rgb(255 255 255 / 10%);
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 999px;
  letter-spacing: 0.12em;
  font-size: 12px;
}

.login-hero h1 {
  margin: 0;
  font-size: 56px;
  line-height: 1.1;
  letter-spacing: -0.04em;
}

.login-hero p {
  max-width: 520px;
  margin: 22px 0 0;
  color: #cbd5e1;
  font-size: 18px;
  line-height: 1.8;
}

.login-card {
  padding: 36px;
  background: rgb(255 255 255 / 94%);
  border: 1px solid rgb(255 255 255 / 60%);
  border-radius: 24px;
  box-shadow: 0 28px 70px rgb(15 23 42 / 35%);
  backdrop-filter: blur(16px);
}

.login-card h2 {
  margin: 0;
  color: #111827;
  font-size: 28px;
}

.login-subtitle {
  margin: 8px 0 26px;
  color: #64748b;
}

.login-button {
  width: 100%;
  margin-top: 6px;
}

.app-page {
  height: 100vh;
  background: #eef2f7;
  overflow: hidden;
}

.app-shell {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
  height: 100vh;
  overflow: hidden;
}

.sidebar {
  height: 100vh;
  padding: 24px 18px;
  color: #e5e7eb;
  background: linear-gradient(180deg, #111827 0%, #0f172a 100%);
  box-shadow: 16px 0 40px rgb(15 23 42 / 10%);
  overflow-y: auto;
}

.sidebar-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 28px;
  padding: 4px 6px 20px;
  border-bottom: 1px solid rgb(255 255 255 / 10%);
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  color: #fff;
  background: linear-gradient(135deg, #2563eb, #38bdf8);
  border-radius: 14px;
  font-weight: 700;
}

.sidebar-brand h1 {
  margin: 0;
  color: #fff;
  font-size: 20px;
}

.sidebar-brand p {
  margin: 4px 0 0;
  color: #94a3b8;
  font-size: 12px;
}

.side-menu {
  border-right: 0;
  background: transparent;
}

.side-menu :deep(.el-menu-item) {
  height: 46px;
  margin: 6px 0;
  color: #cbd5e1;
  border-radius: 12px;
}

.side-menu :deep(.el-menu-item:hover),
.side-menu :deep(.el-menu-item.is-active) {
  color: #fff;
  background: rgb(59 130 246 / 22%);
}

.workspace {
  display: flex;
  flex-direction: column;
  min-width: 0;
  height: 100vh;
  padding: 28px;
  overflow: hidden;
  overflow-x: hidden;
  box-sizing: border-box;
}

.content-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 22px;
}

.content-topbar h2 {
  margin: 0;
  color: #0f172a;
  font-size: 28px;
}

.content-topbar p {
  margin: 8px 0 0;
  color: #64748b;
}

.content-card {
  flex: 1;
  min-height: 0;
  padding: 22px;
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 22px;
  box-shadow: 0 18px 48px rgb(15 23 42 / 8%);
  overflow: auto;
}
.el-card {
  margin-bottom: 16px;
  border-radius: 16px;
}
.inline-edit-form {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.inline-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 0 12px;
}

.inline-save-button {
  margin-left: auto;
}

.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  margin-bottom: 16px;
}

.toolbar-filters {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-right: auto;
  color: #64748b;
}

.table-image {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 6px;
  background: #f3f4f6;
}

.spec-list {
  display: grid;
  gap: 6px;
}

.spec-line {
  display: grid;
  grid-template-columns: 80px 90px 1fr;
  gap: 10px;
  align-items: center;
  padding: 7px 10px;
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
}

.spec-name {
  color: #0f172a;
  font-weight: 600;
}

.spec-price {
  color: #2563eb;
  font-weight: 600;
}

.spec-stock {
  color: #64748b;
}

.muted-text {
  color: #94a3b8;
}

.full {
  width: 100%;
}
.w180 {
  width: 180px;
}
.sku-list {
  display: grid;
  gap: 8px;
  width: 100%;
}
.sku-head {
  display: grid;
  grid-template-columns: 1fr 160px 160px 80px;
  gap: 8px;
  color: #6b7280;
  font-size: 13px;
}
.sku-row {
  display: grid;
  grid-template-columns: 1fr 160px 160px 80px;
  gap: 8px;
}
.form-tip {
  color: #6b7280;
  font-size: 13px;
  line-height: 1.6;
}
pre {
  white-space: pre-wrap;
}

@media (max-width: 900px) {
  .login-shell {
    grid-template-columns: 1fr;
    padding: 48px 0;
  }

  .login-hero h1 {
    font-size: 42px;
  }

  .app-shell {
    grid-template-columns: 1fr;
  }

  .sidebar {
    position: static;
  }
}
</style>
