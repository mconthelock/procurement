<?php
defined('BASEPATH') OR exit('No direct script access allowed');

class Budget extends MY_Controller {
    public function __construct() {
        parent::__construct();
    }

    private function renderBudgetPage($view, $pageKey, $pageTitle, $pageSubtitle, $bundle = 'Budget_shell', $extra = []) {
        $this->views($view, array_merge([
            'title' => 'budget-' . $pageKey,
            'pageKey' => $pageKey,
            'pageTitle' => $pageTitle,
            'pageSubtitle' => $pageSubtitle,
            'bundle' => $bundle,
        ], $extra));
    }

    public function index() {
        $this->breadcrumb->add('Budget Management');
        $this->renderBudgetPage(
            'Budget/index',
            'dashboard',
            'Budget Dashboard',
            'ภาพรวมงบประมาณประจำปี • Executive & Department Budget Overview (FY Apr–Mar)',
            'Budget_dashboard'
        );
    }

    public function categories() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Category Tree Manager');
        $this->renderBudgetPage(
            'Budget/categories',
            'categories',
            'Category Tree Manager',
            'จัดการโครงสร้างหมวดหมู่งบประมาณ 2 หลัก และหมวดย่อยแบบลำดับชั้น (Leaf Node Input & Auto-Rollup)',
            'Budget_categories'
        );
    }

    public function approval_rules() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Budget Approval Rules');
        $this->renderBudgetPage(
            'Budget/approval-rules',
            'approval-rules',
            'Budget Approval Rules',
            'ตั้งค่าผู้อนุมัติงบประมาณสำหรับการเปิด PR ตามหมวดงบและช่วงวงเงิน (เช่น < 100,000 อนุมัติ DEM, >= 100,000 เพิ่ม DIM)',
            'Budget_approval_rules'
        );
    }

    public function gl_mapping() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('GL Account Mapping');
        $this->renderBudgetPage(
            'Budget/gl-mapping',
            'gl-mapping',
            'GL Account Mapping',
            'ผูกหมวดย่อยล่างสุด (Leaf Categories) เข้ากับรหัสบัญชีกลาง GL Account แบบ N:1 (เฉพาะฝ่ายบัญชี)',
            'Budget_gl_mapping'
        );
    }

    public function cycles() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Budget Cycle & Roll-over');
        $this->renderBudgetPage(
            'Budget/cycles',
            'cycles',
            'Budget Cycle & Annual Roll-over',
            'ตั้งค่าปีบัญชี (Apr–Mar), เปิด-ปิดรอบ OB / MYR / FYR, กำหนดเดือน Lock Actual และสั่ง Annual Roll-over',
            'Budget_cycles'
        );
    }

    public function plans() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Budget Plan List');
        $this->renderBudgetPage(
            'Budget/plans',
            'plans',
            'Budget Plan List',
            'รายการแผนงบประมาณ 5 ปี, เลขฟอร์มขออนุมัติ IEBGP_ และ Approved Snapshots แยกตามรอบ OB / MYR / FYR',
            'Budget_plans'
        );
    }

    public function plan_edit($id = '') {
        $planId = urldecode($id);
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Budget Plan List', base_url('budget/plans'));
        $this->breadcrumb->add('Workspace: ' . $planId);
        $this->renderBudgetPage(
            'Budget/plan-edit',
            'plan-edit',
            '5-Year Budget & Payment Workspace',
            'กรอกแผนงบประมาณ 5 ปี (Y0–Y4), Auto-Rollup, Payment Plan (Auto-Offset & Override) และ Import/Export Excel',
            'Budget_plan_edit',
            ['planId' => $planId]
        );
    }

    public function form_view($nno = '', $vorgno = '', $cyear = '', $cyear2 = '', $runno = '') {
        $formKey = [
            'nno' => urldecode($nno),
            'vorgno' => urldecode($vorgno),
            'cyear' => urldecode($cyear),
            'cyear2' => urldecode($cyear2),
            'runno' => urldecode($runno),
        ];
        $ref = implode('/', array_values($formKey));
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Budget Plan List', base_url('budget/plans'));
        $this->breadcrumb->add('IEBGP Form ' . $ref);
        $this->renderBudgetPage(
            'Budget/placeholder',
            'forms',
            'Budget Approval Form (IEBGP_)',
            'ตรวจสอบและอนุมัติเอกสารคำของบประมาณผ่าน Documents Form (' . $ref . ')',
            'Budget_shell',
            ['formKey' => $formKey, 'phaseNote' => 'Scheduled for Phase 8']
        );
    }

    public function shared_pools() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Shared Pool Monitor');
        $this->renderBudgetPage(
            'Budget/shared-pools',
            'shared-pools',
            'Shared Pool Monitor',
            'ติดตามวงเงินงบกองกลาง (Shared Pool) และยอดเบิกใช้แยกตามแผนก / Cost Center ผู้เบิกใช้จริง (Consumer Tracking)',
            'Budget_shared_pools'
        );
    }

    public function transactions() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Budget Ledger (PR/PO)');
        $this->renderBudgetPage(
            'Budget/transactions',
            'transactions',
            'Budget Ledger (PR / PO / GR / INV)',
            'รายการจองงบ (Commitment) และยอดใช้จริง (Actual) แสดงยอดแปลง THB, Consumer Cost Center และ YTD Warning',
            'Budget_transactions'
        );
    }

    public function report_actual_vs_budget() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Budget vs. Actual Report');
        $this->renderBudgetPage(
            'Budget/report-actual-vs-budget',
            'report-actual-vs-budget',
            'Budget vs. Actual Report',
            'รายงานเปรียบเทียบ Budget / Commitment / Actual / Available รายเดือน, YTD และทั้งปี',
            'Budget_report_actual_vs_budget'
        );
    }

    public function report_variance() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Variance Analysis Report');
        $this->renderBudgetPage(
            'Budget/report-variance',
            'report-variance',
            'Variance Analysis Report',
            'เปรียบเทียบ Snapshot ข้ามรอบ (OB vs. MYR vs. FYR vs. Actual) พร้อมผลต่าง THB และ %',
            'Budget_report_variance'
        );
    }

    public function report_five_year() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('5-Year Plan Overview');
        $this->renderBudgetPage(
            'Budget/report-five-year',
            'report-five-year',
            '5-Year Budget Plan Overview',
            'ภาพรวมและแนวโน้มงบประมาณระยะกลาง 5 ปี (Y0–Y4) แยกตามฝ่าย แผนก และประเภทงบ 2 หลัก',
            'Budget_report_five_year'
        );
    }

    public function report_cash_flow() {
        $this->breadcrumb->add('Budget Management', base_url('budget'));
        $this->breadcrumb->add('Cash Flow / Payment Plan');
        $this->renderBudgetPage(
            'Budget/report-cash-flow',
            'report-cash-flow',
            'Cash Flow / Payment Plan Report',
            'ประมาณการกระแสเงินสดจ่ายรายเดือน (รวมยอดเลื่อนข้ามปีบัญชี) แยกตามเดือนที่จ่าย, แผนก และ GL Account',
            'Budget_report_cash_flow'
        );
    }
}
