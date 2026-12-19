#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
企業職人 ― 変換スクリプト（kigyo-shokunin-convert.py）

Snow Moon Ver.20261211.1.3

====================================================================
■ このプログラムは何をするものか
====================================================================
kigyo-shokunin-collect.py が集めた有価証券報告書のXBRL
（zipファイル）を読み解き、使いやすいCSVに変換する道具です。

  収集（collect）→ 変換（このファイル）→ 表示（HTML）

という流れの、真ん中の工程です。

====================================================================
■ 使い方
====================================================================
  python kigyo-shokunin-convert.py --preset map
      地図表示用CSV（kigyo-map.csv）を作る
  python kigyo-shokunin-convert.py --preset finance
      財務分析用CSV（kigyo-finance.csv）を作る
  python kigyo-shokunin-convert.py --preset detail
      詳細CSV（kigyo-detail.csv）を作る。
      地図用＋財務用＋会社詳細（代表者・平均年収・
      セグメント・大株主・役員など、取れるだけ全部）
  python kigyo-shokunin-convert.py --preset all
      全項目の縦持ちCSV（kigyo-all.csv）を作る
  python kigyo-shokunin-convert.py --preset map --geocode
      本店所在地から緯度経度も求める（国土地理院API使用）

主なオプション（詳しくは --help）:
  --data-dir フォルダ  収集データの場所
  --output ファイル    出力CSVの名前
  --items 要素名,...   追加で出したいXBRL要素名（カンマ区切り）
  --geocode            住所→緯度経度（キャッシュ付き・再開可能）
  --limit 100          処理するzip数の上限（試し運転用）

====================================================================
■ XBRLの読み方について（あとで手直しする人へ）
====================================================================
有価証券報告書のXBRLには2つの形式があります。

  1. XBRLインスタンス（.xbrlファイル）
     数値がタグとして並んでいる、機械向けの形式。
  2. インラインXBRL（.htm / .xhtmlファイル）
     人が読むHTMLの中に、数値が ix:nonFraction などの
     タグで埋め込まれている形式。今のEDINETはこちらが主流。

このスクリプトは両方を読みます。どちらも「要素名（何の数字か）
＋コンテキスト（いつの・連結か個別か）＋値」の組に直してから
処理するので、後の工程は形式を気にしません。

財務数値は「連結・当期」を優先します。会計基準
（日本基準／IFRS／米国基準）で要素名が違うため、
項目ごとに候補リストを持ち、見つかったものを使います。
候補を増やしたい時は、下の FINANCE_CANDIDATES を編集して
ください。

====================================================================
■ 設計方針
====================================================================
・標準ライブラリだけを使います。pip install は不要です。
・1ファイルの失敗で全体を止めません。最後に成功／失敗件数を
  表示します。
・同じ会社・同じ決算期の書類が複数ある場合（訂正報告書など）は
  提出日時が新しいものを優先します。
・出力CSVはUTF-8 BOM付き（Excelでそのまま開けます）。
・金額は円単位の整数にそろえます（XBRLの scale 属性＝
  「百万円単位」などの倍率を反映します）。
"""

import argparse
import csv
import html as html_module
import io
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path
from xml.etree import ElementTree

# --------------------------------------------------------------------
# 財務項目の候補リスト
# --------------------------------------------------------------------
# 会計基準や記載場所によって要素名が違うため、項目ごとに
# 「ありそうな要素名」を優先順に並べる。
# 名前空間（jppfs_cor: など）は付けず、要素名だけを書く。
# 新しい要素名を見つけたら、ここに足すだけでよい。

FINANCE_CANDIDATES = {
    "売上高": [
        "NetSalesSummaryOfBusinessResults",          # 経営指標（日本基準）
        "NetSales",                                  # 損益計算書（日本基準）
        "RevenueIFRS",                               # IFRS
        "RevenueIFRSSummaryOfBusinessResults",
        "RevenuesUSGAAPSummaryOfBusinessResults",    # 米国基準
        "OperatingRevenue1SummaryOfBusinessResults", # 銀行・証券など
        "OperatingRevenue1",
        "OperatingRevenuesSummaryOfBusinessResults",
        "GrossOperatingRevenueSummaryOfBusinessResults",
        "RevenueFromContractsWithCustomersIFRS",
        "SalesAndFinancialServicesRevenueIFRS",
    ],
    "営業利益": [
        "OperatingIncome",
        "OperatingIncomeLossSummaryOfBusinessResults",
        "OperatingProfitLossIFRS",
        "OperatingIncomeLossIFRS",
        "OperatingIncomeLossUSGAAPSummaryOfBusinessResults",
    ],
    "経常利益": [
        "OrdinaryIncome",
        "OrdinaryIncomeLossSummaryOfBusinessResults",
        # IFRSには経常利益の概念が無いので、税引前利益で代用する。
        "ProfitLossBeforeTaxIFRS",
        "IncomeBeforeIncomeTaxesUSGAAPSummaryOfBusinessResults",
    ],
    "当期純利益": [
        "ProfitLossAttributableToOwnersOfParent",
        "NetIncomeLossSummaryOfBusinessResults",
        "ProfitLossAttributableToOwnersOfParentIFRS",
        "ProfitLossIFRS",
        "NetIncomeLossUSGAAPSummaryOfBusinessResults",
        "ProfitLoss",
    ],
    "総資産": [
        "Assets",
        "TotalAssetsSummaryOfBusinessResults",
        "AssetsIFRS",
        "TotalAssetsIFRSSummaryOfBusinessResults",
        "TotalAssetsUSGAAPSummaryOfBusinessResults",
    ],
    "純資産": [
        "NetAssets",
        "NetAssetsSummaryOfBusinessResults",
        "EquityIFRS",
        "EquityAttributableToOwnersOfParentIFRS",
        "TotalEquityIFRSSummaryOfBusinessResults",
        "NetAssetsUSGAAPSummaryOfBusinessResults",
    ],
    "従業員数": [
        "NumberOfEmployees",
        "NumberOfEmployeesSummaryOfBusinessResults",
        "NumberOfEmployeesIFRS",
    ],
    "資本金": [
        "CapitalStock",
        "CapitalStockSummaryOfBusinessResults",
        "IssuedCapitalIFRS",
        "ShareCapitalIFRS",
    ],
    "現金及び預金": [
        "CashAndDeposits",
        "CashAndCashEquivalentsIFRS",
        "CashAndCashEquivalentsSummaryOfBusinessResults",
    ],
    "営業キャッシュフロー": [
        "NetCashProvidedByUsedInOperatingActivities",
        "NetCashProvidedByUsedInOperatingActivitiesSummaryOfBusinessResults",
        "CashFlowsFromUsedInOperatingActivitiesIFRS",
    ],
    "投資キャッシュフロー": [
        "NetCashProvidedByUsedInInvestingActivities",
        "NetCashProvidedByUsedInInvestingActivitiesSummaryOfBusinessResults",
        "CashFlowsFromUsedInInvestingActivitiesIFRS",
    ],
    "財務キャッシュフロー": [
        "NetCashProvidedByUsedInFinancingActivities",
        "NetCashProvidedByUsedInFinancingActivitiesSummaryOfBusinessResults",
        "CashFlowsFromUsedInFinancingActivitiesIFRS",
    ],
    "1株当たり当期純利益": [
        "BasicEarningsLossPerShareSummaryOfBusinessResults",
        "EarningsPerShareBasicIFRS",
        "BasicEarningsLossPerShareIFRSSummaryOfBusinessResults",
        "NetIncomeLossPerShareUSGAAPSummaryOfBusinessResults",
        "BasicEarningsLossPerShare",
    ],
}

# 本店所在地の候補（表紙の要素）。見つからなければ、
# 名前に Address を含む要素も探し、最後にコード一覧で補う。
ADDRESS_CANDIDATES = [
    "HeadOfficeAddressCoverPage",
    "AddressOfRegisteredHeadOfficeCoverPage",
    "AddressOfHeadOfficeCoverPage",
    "RegisteredHeadOfficeAddressCoverPage",
]

# 会社名の候補（表紙の要素）。
COMPANY_NAME_CANDIDATES = [
    "CompanyNameCoverPage",
    "FilerNameInJapaneseDEI",
    "CompanyNameInJapaneseDEI",
]

# 主要設備のテキストブロック候補。
# 「主要な設備の状況」の記載から事業所名と所在地を拾う。
FACILITIES_CANDIDATES = [
    "MajorFacilitiesTextBlock",
    "DescriptionOfMajorFacilitiesTextBlock",
    "MajorEquipmentTextBlock",
]


# --------------------------------------------------------------------
# 詳細項目（detailプリセット）の候補リスト
# --------------------------------------------------------------------
# 「あるだけ情報表示」の方針で、有価証券報告書から取れる項目は
# できるだけ全部拾う。要素名が会社・様式で揺れる項目は、
# 候補リストに加えて要素名の部分一致検索でも探す。
# 形式: 列名 -> (候補要素名リスト, 検索条件リスト, 書式)
#   検索条件は「要素名に全部含む語」のタプルのリスト（どれか一致で可）
#   書式: int=整数 / dec1=小数1桁 / pct=％（小数表記は100倍） /
#         yen2=円・銭の小数2桁 / mult=倍（小数2桁）

DETAIL_NUMERIC_CANDIDATES = {
    "平均年齢": (
        ["AverageAgeYearsInformationAboutEmployees",
         "AverageAgeOfEmployees", "AverageAgeYears"],
        [("AverageAge",)], "dec1"),
    "平均勤続年数": (
        ["AverageLengthOfServiceYearsInformationAboutEmployees",
         "AverageYearsOfService", "AverageLengthOfServiceYears"],
        [("Average", "Service"), ("Average", "YearsOfService")], "dec1"),
    "平均年間給与": (
        ["AverageAnnualSalaryInformationAboutEmployees",
         "AverageAnnualSalary"],
        [("AverageAnnualSalary",)], "int"),
    "臨時従業員数": (
        ["AverageNumberOfTemporaryEmployees",
         "NumberOfTemporaryEmployees"],
        [("TemporaryEmployees",)], "int"),
    "設備投資額": (
        ["CapitalExpenditures",
         "PaymentsForPurchaseOfPropertyPlantAndEquipment",
         "PurchaseOfPropertyPlantAndEquipmentIFRS"],
        [("CapitalExpenditure",)], "int"),
    "研究開発費": (
        ["ResearchAndDevelopmentExpenses",
         "ResearchAndDevelopmentCostIFRS",
         "ResearchAndDevelopmentExpensesIFRS"],
        [("ResearchAndDevelopment", "Expenses"),
         ("ResearchAndDevelopment", "Cost")], "int"),
    "ROE": (
        ["RateOfReturnOnEquitySummaryOfBusinessResults",
         "ReturnOnEquitySummaryOfBusinessResults"],
        [("ReturnOnEquity",)], "pct"),
    "ROA": (
        ["RateOfReturnOnAssetsSummaryOfBusinessResults",
         "ReturnOnAssetsSummaryOfBusinessResults"],
        [("ReturnOnAssets",)], "pct"),
    "配当金（1株）": (
        ["DividendPerShareSummaryOfBusinessResults",
         "DividendsPerShareSummaryOfBusinessResults",
         "DividendPerShare"],
        [("Dividend", "PerShare")], "yen2"),
    "配当性向": (
        ["PayoutRatioSummaryOfBusinessResults", "PayoutRatio"],
        [("PayoutRatio",)], "pct"),
    "発行済株式数": (
        ["TotalNumberOfIssuedSharesSummaryOfBusinessResults",
         "NumberOfSharesIssuedAndOutstanding",
         "TotalNumberOfIssuedShares"],
        [("NumberOfIssuedShares",), ("SharesIssued",)], "int"),
    "1株当たり純資産": (
        ["NetAssetsPerShareSummaryOfBusinessResults",
         "EquityPerShareIFRSSummaryOfBusinessResults"],
        [("NetAssetsPerShare",), ("EquityPerShare",)], "yen2"),
    "株価収益率": (
        ["PriceEarningsRatioSummaryOfBusinessResults",
         "PriceEarningsRatio"],
        [("PriceEarningsRatio",)], "mult"),
}

# 有利子負債は単一要素が無いことが多いので、借入金・社債などを合計する。
INTEREST_BEARING_DEBT_CANDIDATES = [
    "ShortTermLoansPayable", "LongTermLoansPayable",
    "BondsPayable", "CurrentPortionOfBonds",
    "BondsAndBorrowingsIFRS", "BorrowingsIFRS",
    "LeaseObligations", "LeaseLiabilitiesIFRS",
]

# 詳細テキスト項目。形式: 列名 -> (候補要素名, 検索条件, 最大文字数)
# テキストブロックは長文になるため、CSVが膨らみすぎないよう
# 上限で切り、切った場合は末尾に「…（以下略）」を付ける。
DETAIL_TEXT_CANDIDATES = {
    "代表者": (
        ["TitleAndNameOfRepresentativeCoverPage",
         "NameAndTitleOfRepresentativeCoverPage",
         "RepresentativeNameCoverPage",
         "NameOfRepresentativeCoverPage"],
        [("Representative", "CoverPage")], 100),
    "設立年月": (
        ["DateOfIncorporation", "DateOfEstablishment",
         "IncorporationDateCoverPage"],
        [("Incorporation",), ("Establishment", "Date")], 50),
    "電話番号": (
        ["TelephoneNumberCoverPage", "PhoneNumberCoverPage"],
        [("Telephone",), ("PhoneNumber",)], 50),
    "事業内容": (
        ["DescriptionOfBusinessTextBlock",
         "BusinessDescriptionTextBlock"],
        [("DescriptionOfBusiness", "TextBlock")], 3000),
    "経営方針": (
        ["ManagementPolicyBusinessEnvironmentIssuesToAddressEtcTextBlock",
         "ManagementPolicyTextBlock"],
        [("ManagementPolicy", "TextBlock")], 2000),
    "事業等のリスク": (
        ["BusinessRisksTextBlock", "RisksOfBusinessTextBlock"],
        [("BusinessRisks", "TextBlock"),
         ("Risks", "TextBlock")], 2000),
    "子会社・関係会社": (
        ["InformationAboutAffiliatedEntitiesTextBlock",
         "AffiliatedEntitiesTextBlock",
         "ConsolidatedSubsidiariesTextBlock"],
        [("Affiliated", "TextBlock"),
         ("Subsidiaries", "TextBlock")], 2000),
}

# 出力列の定義。map が基本で、finance はその拡張、
# detail はさらに会社詳細を足した全部入り。
MAP_COLUMNS = [
    "証券コード", "会社名", "EDINETコード", "決算期", "本店所在地",
    "緯度", "経度", "業種", "売上高", "営業利益", "経常利益",
    "当期純利益", "主要設備所在地", "書類管理番号",
]
FINANCE_EXTRA_COLUMNS = [
    "総資産", "純資産", "自己資本比率", "従業員数", "資本金",
    "現金及び預金", "営業キャッシュフロー", "投資キャッシュフロー",
    "財務キャッシュフロー", "1株当たり当期純利益",
]
DETAIL_EXTRA_COLUMNS = [
    "代表者", "設立年月", "決算月", "監査法人", "電話番号",
    "平均年齢", "平均勤続年数", "平均年間給与", "臨時従業員数",
    "事業内容", "セグメント別売上高", "設備投資額", "研究開発費",
    "ROE", "ROA", "配当金（1株）", "配当性向", "有利子負債",
    "発行済株式数", "1株当たり純資産", "株価収益率",
    "大株主", "役員", "子会社・関係会社", "経営方針", "事業等のリスク",
]
ALL_COLUMNS = [
    "証券コード", "会社名", "EDINETコード", "決算期", "書類管理番号",
    "要素名", "コンテキスト", "期間開始", "期間終了", "単位", "値",
]

# 国土地理院の住所検索API（無料・キー不要）。
GEOCODE_API = "https://msearch.gsi.go.jp/address-search/AddressSearch"
GEOCODE_INTERVAL = 1.0  # アクセス間隔（秒）。相手への礼儀。

USER_AGENT = "kigyo-shokunin-convert/1.0 (Snow Moon)"


# --------------------------------------------------------------------
# XBRLの部品：コンテキストとファクト
# --------------------------------------------------------------------

class Context:
    """コンテキスト＝「いつの・どの範囲の数字か」の定義。

    例：2025年4月1日～2026年3月31日、連結、といった情報。
    XBRLでは数値（ファクト）が contextRef でこれを指す。
    """

    def __init__(self, context_id):
        self.id = context_id
        self.period_start = ""   # 期間の開始日（YYYY-MM-DD）
        self.period_end = ""     # 期間の終了日、または時点（instant）
        self.is_instant = False  # 「○年○月○日現在」の時点型か
        self.members = {}        # 次元名 → メンバー名（連結/個別など）

    @property
    def consolidation(self):
        """'consolidated'（連結）/ 'non-consolidated'（個別）/ ''（指定なし）。

        次元定義から読むのが正式だが、コンテキストID自体に
        ConsolidatedMember 等と書かれていることも多いので、
        両方を見る。
        """
        for dimension, member in self.members.items():
            if "ConsolidatedOrNonConsolidated" in dimension:
                if member.startswith("NonConsolidated"):
                    return "non-consolidated"
                if member.startswith("Consolidated"):
                    return "consolidated"
        if "NonConsolidatedMember" in self.id:
            return "non-consolidated"
        if "ConsolidatedMember" in self.id:
            return "consolidated"
        return ""

    @property
    def is_prior(self):
        """前期以前のコンテキストか（IDの命名慣習で判定）。"""
        return bool(re.search(r"Prior\d*Year|PreviousYear", self.id))

    @property
    def is_current(self):
        """当期のコンテキストか（IDの命名慣習で判定）。"""
        return "CurrentYear" in self.id or "Current" in self.id


class Fact:
    """ファクト＝1つの数値・文字列と、その素性。"""

    def __init__(self, name, context_id, unit, raw_text, scale=0, sign=""):
        self.name = name              # 要素名（名前空間なし）
        self.context_id = context_id  # 参照するコンテキストID
        self.unit = unit              # 単位（JPY, shares, pure など）
        self.raw_text = raw_text      # 元の文字列
        self.scale = scale            # 10の何乗か（百万円単位なら6）
        self.sign = sign              # "-" ならマイナス表示

    def as_number(self):
        """数値として読む。読めなければ None。

        カンマ、△▲（マイナスの意味）、括弧書きのマイナス、
        scale（倍率）、sign属性をすべて反映する。
        """
        text = (self.raw_text or "").strip()
        if not text or text in ("-", "－", "―", "—"):
            return None
        negative = False
        if text[0] in "△▲":
            negative = True
            text = text[1:]
        if text.startswith("(") and text.endswith(")"):
            negative = True
            text = text[1:-1]
        # 全角数字・全角記号を半角に寄せる。
        text = text.translate(str.maketrans(
            "０１２３４５６７８９．，－", "0123456789.,-"))
        text = text.replace(",", "").replace(" ", "").replace("　", "")
        try:
            value = float(text)
        except ValueError:
            return None
        value *= 10 ** self.scale
        if negative or self.sign == "-":
            value = -abs(value)
        return value

    def as_int_text(self):
        """円単位の整数文字列にする。読めなければ空文字。"""
        value = self.as_number()
        if value is None:
            return ""
        return str(int(round(value)))

    def as_text(self):
        """文字列として読む（HTMLタグは除去）。"""
        return strip_html(self.raw_text or "").strip()


def local_name(tag):
    """'{名前空間}要素名' から要素名だけを取り出す。"""
    return tag.rsplit("}", 1)[-1] if "}" in tag else tag


def strip_html(text):
    """テキストブロック中のHTMLタグを取り除き、読みやすい文にする。

    XBRLのテキストブロックには表などのHTMLが埋め込まれている。
    タグを空白に置き換え、&amp; などの実体参照を戻す。
    """
    if not text:
        return ""
    # <br> や行・セルの区切りは空白にしておく（語がくっつかないよう）。
    text = re.sub(r"(?i)<br\s*/?>", " ", text)
    text = re.sub(r"(?i)</(p|tr|td|th|div|li)>", " ", text)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html_module.unescape(text)
    return re.sub(r"[ \t　]+", " ", text)


# --------------------------------------------------------------------
# XBRLファイルの解析（インスタンス／インライン共通）
# --------------------------------------------------------------------

def parse_context_element(elem):
    """<context> 要素1つを Context に変換する。"""
    ctx = Context(elem.get("id") or "")
    for node in elem.iter():
        name = local_name(node.tag)
        text = (node.text or "").strip()
        if name == "instant" and text:
            ctx.period_end = text[:10]
            ctx.is_instant = True
        elif name == "startDate" and text:
            ctx.period_start = text[:10]
        elif name == "endDate" and text:
            ctx.period_end = text[:10]
        elif name in ("explicitMember", "typedMember"):
            # dimension属性＝次元名、中身＝メンバー名。
            # どちらも「jppfs_cor:ConsolidatedMember」のような
            # 接頭辞付きなので、コロンの後ろだけ取る。
            dimension = (node.get("dimension") or "").split(":")[-1]
            member = text.split(":")[-1]
            if dimension:
                ctx.members[dimension] = member
    return ctx


def parse_xbrl_bytes(data):
    """XBRL（.xbrl）またはインラインXBRL（.htm）のバイト列を読む。

    戻り値は (contexts: ID→Context, facts: [Fact, ...])。
    解析できない場合は例外を投げる（呼び出し側で1ファイル分の
    失敗として扱う）。
    """
    # インラインXBRLのHTMLはXMLとして読める形（XHTML）で
    # 配布されるのが原則。まずXMLとして試みる。
    root = ElementTree.fromstring(data)

    contexts = {}
    facts = []

    for elem in root.iter():
        name = local_name(elem.tag)

        if name == "context":
            ctx = parse_context_element(elem)
            if ctx.id:
                contexts[ctx.id] = ctx
            continue

        # インラインXBRLの数値・文字列タグ。
        if name in ("nonFraction", "nonNumeric"):
            fact_name = (elem.get("name") or "").split(":")[-1]
            if not fact_name:
                continue
            # 中身は子要素を含むことがある（テキストブロック等）ので
            # itertext で全部つなげる。
            raw = "".join(elem.itertext())
            try:
                scale = int(elem.get("scale") or 0)
            except ValueError:
                scale = 0
            facts.append(Fact(
                name=fact_name,
                context_id=elem.get("contextRef") or "",
                unit=(elem.get("unitRef") or "").split(":")[-1],
                raw_text=raw,
                scale=scale,
                sign=elem.get("sign") or "",
            ))
            continue

        # 通常のXBRLインスタンスのファクト。
        # contextRef属性を持つ要素がファクト、と見分ける。
        context_ref = elem.get("contextRef")
        if context_ref:
            raw = "".join(elem.itertext())
            facts.append(Fact(
                name=name,
                context_id=context_ref,
                unit=(elem.get("unitRef") or "").split(":")[-1],
                raw_text=raw,
            ))

    return contexts, facts


def read_company_zip(zip_path):
    """1社分のzipを開き、XBRLを全部読んでまとめる。

    zipの中には .xbrl と、インラインXBRLの .htm が複数入っている。
    同じ数値が両方に入っていることもあるが、後の選択処理で
    優先順位を付けて1つに絞るので、ここでは全部集める。
    1ファイル読めなくても、他のファイルで続行する。
    """
    contexts = {}
    facts = []
    read_any = False
    with zipfile.ZipFile(zip_path) as zf:
        for info in zf.infolist():
            lower = info.filename.lower()
            if not lower.endswith((".xbrl", ".htm", ".xhtml")):
                continue
            try:
                data = zf.read(info.filename)
                file_contexts, file_facts = parse_xbrl_bytes(data)
            except Exception:
                # 読めないファイルは飛ばす（他のファイルで補える）。
                continue
            contexts.update(file_contexts)
            facts.extend(file_facts)
            read_any = True
    if not read_any:
        raise ValueError("XBRLファイルが読み取れませんでした")
    return contexts, facts


# --------------------------------------------------------------------
# ファクトの選択（連結・当期を優先）
# --------------------------------------------------------------------

def fact_priority(fact, contexts, candidate_index, target_period_end):
    """小さいほど優先、という並び替えキーを作る。

    優先順位の考え方:
      1. 前期以前（PriorYear等）は後回し
      2. 連結 ＞ 指定なし ＞ 個別
      3. 候補リストの早い要素名を優先
      4. 対象期間の終了日と一致するものを優先
      5. それでも並んだら期間終了日が新しいもの
    """
    ctx = contexts.get(fact.context_id)
    prior_penalty = 1 if (ctx and ctx.is_prior) else 0
    consolidation = ctx.consolidation if ctx else ""
    consol_rank = {"consolidated": 0, "": 1, "non-consolidated": 2}[consolidation]
    period_end = ctx.period_end if ctx else ""
    period_match = 0 if (target_period_end and period_end == target_period_end) else 1
    # 日付文字列は辞書順＝日付順なので、マイナス代わりに
    # 「新しい順」へ反転させるため、符号付き数値に直す。
    period_sort = -int(period_end.replace("-", "") or 0) \
        if period_end.replace("-", "").isdigit() else 0
    return (prior_penalty, consol_rank, candidate_index,
            period_match, period_sort)


def pick_fact(facts, contexts, candidate_names, target_period_end,
              numeric=True):
    """候補要素名の中から、最もふさわしいファクトを1つ選ぶ。"""
    best = None
    best_key = None
    index_of = {name: i for i, name in enumerate(candidate_names)}
    for fact in facts:
        idx = index_of.get(fact.name)
        if idx is None:
            continue
        if numeric and fact.as_number() is None:
            continue
        if not numeric and not fact.as_text():
            continue
        key = fact_priority(fact, contexts, idx, target_period_end)
        if best_key is None or key < best_key:
            best, best_key = fact, key
    return best


def pick_by_name_search(facts, contexts, target_period_end,
                        must_contain, must_not_contain=()):
    """要素名に特定の語を含むファクトを探す（候補リストの保険）。

    例：本店所在地は会社や様式で要素名が揺れるため、
    「Address と CoverPage を含む」といった探し方も併用する。
    テキストブロック（TextBlock）は長文なので除外する。
    """
    candidates = []
    for fact in facts:
        if fact.name.endswith("TextBlock"):
            continue
        if not all(word in fact.name for word in must_contain):
            continue
        if any(word in fact.name for word in must_not_contain):
            continue
        if not fact.as_text():
            continue
        candidates.append(fact)
    if not candidates:
        return None
    candidates.sort(
        key=lambda f: fact_priority(f, contexts, 0, target_period_end))
    return candidates[0]


# --------------------------------------------------------------------
# 主要設備所在地の抽出
# --------------------------------------------------------------------

PREFECTURES = (
    "北海道|青森県|岩手県|宮城県|秋田県|山形県|福島県|茨城県|栃木県|"
    "群馬県|埼玉県|千葉県|東京都|神奈川県|新潟県|富山県|石川県|福井県|"
    "山梨県|長野県|岐阜県|静岡県|愛知県|三重県|滋賀県|京都府|大阪府|"
    "兵庫県|奈良県|和歌山県|鳥取県|島根県|岡山県|広島県|山口県|徳島県|"
    "香川県|愛媛県|高知県|福岡県|佐賀県|長崎県|熊本県|大分県|宮崎県|"
    "鹿児島県|沖縄県"
)

# 「事業所名（都道府県市区町村…）」の形を拾う正規表現。
# 事業所名は句読点や空白を越えて長く取らないよう制限する。
FACILITY_PATTERN = re.compile(
    r"([^\s、。・:：;；()（）\[\]【】「」]{2,30}?)"
    r"[（(]\s*(" + PREFECTURES + r")[^)）]{0,40}[)）]"
)


def extract_facilities(facts, contexts, target_period_end):
    """主要設備のテキストブロックから「名称（所在地）;...」を作る。

    記載形式は会社ごとに違うため、取れる範囲で拾う。
    取れなければ空文字（無理に埋めない）。
    """
    fact = pick_fact(facts, contexts, FACILITIES_CANDIDATES,
                     target_period_end, numeric=False)
    if fact is None:
        # 候補名に無くても、名前に Facilities と TextBlock を
        # 含む要素があればそれを使う。
        for f in facts:
            if "Facilities" in f.name and f.name.endswith("TextBlock") \
                    and f.as_text():
                fact = f
                break
    if fact is None:
        return ""

    text = fact.as_text()
    found = []
    seen = set()
    for match in FACILITY_PATTERN.finditer(text):
        name = match.group(1).strip(" 　・-－")
        # 直前の文の尻尾が混ざることがあるので、
        # 「は」「に」等の助詞で切れた後ろ側だけを残す工夫。
        for sep in ("における", "として", "では", "には"):
            if sep in name:
                name = name.rsplit(sep, 1)[-1]
        location = match.group(0)
        # 所在地部分は括弧の中身をそのまま使う。
        inner = re.search(r"[（(]([^)）]+)[)）]", location)
        place = inner.group(1).strip() if inner else match.group(2)
        if len(name) < 2:
            continue
        entry = f"{name}（{place}）"
        if entry not in seen:
            seen.add(entry)
            found.append(entry)
    return ";".join(found)




# --------------------------------------------------------------------
# 詳細項目の抽出（あるだけ情報表示）
# --------------------------------------------------------------------

def pick_numeric_by_search(facts, contexts, target_period_end,
                           search_tuples):
    """要素名の部分一致で数値ファクトを探す（候補リストの保険）。"""
    candidates = []
    for fact in facts:
        if fact.name.endswith("TextBlock"):
            continue
        if fact.as_number() is None:
            continue
        if any(all(w in fact.name for w in words)
               for words in search_tuples):
            candidates.append(fact)
    if not candidates:
        return None
    candidates.sort(
        key=lambda f: fact_priority(f, contexts, 0, target_period_end))
    return candidates[0]


def format_detail_number(value, fmt):
    """詳細数値を書式に合わせて文字列化する。"""
    if value is None:
        return ""
    if fmt == "int":
        return str(int(round(value)))
    if fmt == "dec1":
        return f"{value:.1f}"
    if fmt == "pct":
        # XBRLの％項目は 0.352 のような小数表記が多い。
        # 2以下なら小数表記とみなして100倍する。
        if abs(value) <= 2:
            value *= 100
        return f"{value:.1f}"
    if fmt in ("yen2", "mult"):
        return f"{value:.2f}"
    return str(value)


def truncate_text(text, limit):
    """長文テキストを上限文字数で切り、切った印を付ける。"""
    text = re.sub(r"\s+", " ", text or "").strip()
    if len(text) <= limit:
        return text
    return text[:limit] + "…（以下略）"


def pick_detail_text(facts, contexts, target_period_end,
                     candidates, search_tuples, limit):
    """詳細テキスト項目を候補→部分一致検索の順で拾う。"""
    fact = pick_fact(facts, contexts, candidates,
                     target_period_end, numeric=False)
    if fact is None:
        for words in search_tuples:
            fact = pick_by_name_search(
                facts, contexts, target_period_end,
                must_contain=words) \
                if not any(w.endswith("TextBlock") for w in words) \
                else None
            if fact is not None:
                break
            # テキストブロックは pick_by_name_search が除外するので、
            # こちらで直接探す。
            block_candidates = [
                f for f in facts
                if all(w in f.name for w in words) and f.as_text()
            ]
            if block_candidates:
                block_candidates.sort(key=lambda f: fact_priority(
                    f, contexts, 0, target_period_end))
                fact = block_candidates[0]
                break
    if fact is None:
        return ""
    return truncate_text(fact.as_text(), limit)


def extract_audit_firm(facts, contexts, target_period_end):
    """監査法人名を拾う（要素名に Audit を含む短いテキスト）。"""
    candidates = []
    for fact in facts:
        if "Audit" not in fact.name or fact.name.endswith("TextBlock"):
            continue
        text = fact.as_text()
        if not text or len(text) > 80:
            continue
        # 監査法人名らしいもの（法人・会計士を含む）を優先する。
        score = 0 if ("監査法人" in text or "会計士" in text) else 1
        candidates.append((score, fact))
    if not candidates:
        return ""
    candidates.sort(key=lambda pair: (
        pair[0],
        fact_priority(pair[1], contexts, 0, target_period_end)))
    return candidates[0][1].as_text()


def format_yen_compact(yen):
    """金額を「48.0兆円」「1,165億円」のような短い表記にする。"""
    if yen is None:
        return ""
    sign = "-" if yen < 0 else ""
    value = abs(yen)
    if value >= 1e12:
        return f"{sign}{value / 1e12:.2f}".rstrip("0").rstrip(".") + "兆円"
    if value >= 1e8:
        return f"{sign}{round(value / 1e8):,}億円"
    if value >= 1e4:
        return f"{sign}{round(value / 1e4):,}万円"
    return f"{sign}{round(value):,}円"


def member_label(member):
    """次元メンバー名を表示用に整える（SegmentMember等の接尾辞を落とす）。"""
    label = member
    for suffix in ("SegmentMember", "Member", "Segment"):
        if label.endswith(suffix) and len(label) > len(suffix):
            label = label[:-len(suffix)]
    # CamelCase を空白区切りにして読みやすくする。
    label = re.sub(r"(?<=[a-z0-9])(?=[A-Z])", " ", label)
    return label.strip()


def extract_segments(facts, contexts, target_period_end):
    """セグメント別売上高を「名前：金額;...」の形で拾う。

    セグメント次元（〜SegmentAxis）を持つ売上高ファクトを探す。
    会社ごとにセグメント名が違うため、メンバー名をそのまま使う。
    """
    sales_names = set(FINANCE_CANDIDATES["売上高"])
    found = {}
    for fact in facts:
        if fact.name not in sales_names:
            continue
        value = fact.as_number()
        if value is None:
            continue
        ctx = contexts.get(fact.context_id)
        if ctx is None or ctx.is_prior:
            continue
        segment = ""
        for dimension, member in ctx.members.items():
            if "Segment" in dimension and "Consolidated" not in member:
                segment = member
                break
        if not segment:
            continue
        if target_period_end and ctx.period_end \
                and ctx.period_end != target_period_end:
            continue
        label = member_label(segment)
        if label and label not in found:
            found[label] = value
    if not found:
        return ""
    items = sorted(found.items(), key=lambda kv: -abs(kv[1]))
    return ";".join(f"{name}：{format_yen_compact(value)}"
                    for name, value in items)


def extract_major_shareholders(facts, contexts, target_period_end):
    """大株主を「名前：持株比率％;...」の形で拾う（上位10）。

    大株主次元を持つファクトをメンバーごとにまとめ、
    名前と持株比率（無ければ持株数）を組み合わせる。
    """
    groups = {}
    for fact in facts:
        if "MajorShareholder" not in fact.name:
            continue
        ctx = contexts.get(fact.context_id)
        if ctx is None or ctx.is_prior:
            continue
        key = tuple(sorted(ctx.members.items())) or (fact.context_id,)
        group = groups.setdefault(key, {"name": "", "ratio": None,
                                        "shares": None})
        if "Name" in fact.name and fact.as_text():
            group["name"] = fact.as_text()
        elif ("Ratio" in fact.name or "Percentage" in fact.name) \
                and fact.as_number() is not None:
            group["ratio"] = fact.as_number()
        elif "Shares" in fact.name and fact.as_number() is not None:
            group["shares"] = fact.as_number()
    rows = [g for g in groups.values() if g["name"]]
    if not rows:
        return ""
    rows.sort(key=lambda g: -(g["ratio"] or 0))
    parts = []
    for group in rows[:10]:
        if group["ratio"] is not None:
            ratio = group["ratio"]
            if abs(ratio) <= 1:
                ratio *= 100
            parts.append(f"{group['name']}：{ratio:.2f}％")
        elif group["shares"] is not None:
            parts.append(f"{group['name']}：{int(group['shares']):,}株")
        else:
            parts.append(group["name"])
    return ";".join(parts)


def extract_officers(facts, contexts, target_period_end):
    """役員を「役職 名前;...」の形で拾う（最大20名）。"""
    groups = {}
    for fact in facts:
        if "Director" not in fact.name \
                and "CorporateAuditor" not in fact.name:
            continue
        if fact.name.endswith("TextBlock"):
            continue
        ctx = contexts.get(fact.context_id)
        if ctx is None or ctx.is_prior:
            continue
        key = tuple(sorted(ctx.members.items())) or (fact.context_id,)
        group = groups.setdefault(key, {"name": "", "title": ""})
        text = fact.as_text()
        if not text or len(text) > 60:
            continue
        if "Name" in fact.name:
            group["name"] = text
        elif "Title" in fact.name or "Position" in fact.name:
            group["title"] = text
    rows = [g for g in groups.values() if g["name"]]
    if not rows:
        return ""
    parts = []
    for group in rows[:20]:
        parts.append(f"{group['title']} {group['name']}".strip())
    return ";".join(parts)


# --------------------------------------------------------------------
# 補完データ：collected.csv と EDINETコード一覧
# --------------------------------------------------------------------

def load_collected(data_dir):
    """collect側の台帳を読む。ファイル名→行、docID→行 の両方を作る。"""
    by_filename = {}
    by_doc_id = {}
    path = data_dir / "collected.csv"
    if not path.is_file():
        return by_filename, by_doc_id
    with path.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            if row.get("ファイル名"):
                by_filename[row["ファイル名"]] = row
            if row.get("docID"):
                by_doc_id[row["docID"]] = row
    return by_filename, by_doc_id


def load_code_list(data_dir):
    """EDINETコード一覧（data/Edinetcode.zip）を読む。

    中のCSVは cp932（Shift_JIS系）で、1行目がダウンロード日、
    2行目が見出しという独特の形をしている。
    戻り値は EDINETコード → {業種, 所在地, 証券コード, 会社名}。
    読めなければ空の辞書（補完なしで続行）。
    """
    result = {}
    path = data_dir / "data" / "Edinetcode.zip"
    if not path.is_file():
        return result
    try:
        with zipfile.ZipFile(path) as zf:
            csv_names = [n for n in zf.namelist()
                         if n.lower().endswith(".csv")]
            if not csv_names:
                return result
            raw = zf.read(csv_names[0])
        text = raw.decode("cp932", errors="replace")
        rows = list(csv.reader(io.StringIO(text)))
    except (zipfile.BadZipFile, OSError):
        return result

    # 見出し行を探す（「EDINETコード」を含む行。全角表記もある）。
    header_index = None
    for i, row in enumerate(rows):
        joined = "".join(row).replace("ＥＤＩＮＥＴ", "EDINET")
        if "EDINETコード" in joined:
            header_index = i
            break
    if header_index is None:
        return result

    header = [cell.replace("ＥＤＩＮＥＴ", "EDINET").strip()
              for cell in rows[header_index]]

    def column_index(*keywords):
        """見出しにキーワードを含む列の番号を探す。"""
        for i, cell in enumerate(header):
            if all(word in cell for word in keywords):
                return i
        return None

    idx_code = column_index("EDINETコード")
    idx_name = column_index("提出者名")
    idx_address = column_index("所在地")
    idx_industry = column_index("業種")
    idx_sec = column_index("証券コード")
    if idx_code is None:
        return result

    for row in rows[header_index + 1:]:
        if len(row) <= idx_code:
            continue
        code = row[idx_code].strip()
        if not code:
            continue

        def cell(idx):
            return row[idx].strip() if idx is not None and idx < len(row) else ""

        result[code] = {
            "会社名": cell(idx_name),
            "所在地": cell(idx_address),
            "業種": cell(idx_industry),
            "証券コード": cell(idx_sec),
        }
    return result


# --------------------------------------------------------------------
# 住所→緯度経度（国土地理院API＋キャッシュ）
# --------------------------------------------------------------------

class Geocoder:
    """住所から緯度経度を求める。結果はCSVにキャッシュする。

    キャッシュがあるので、途中で止めても続きから再開でき、
    同じ住所を二度問い合わせることもない。
    """

    def __init__(self, cache_path, enabled):
        self.cache_path = cache_path
        self.enabled = enabled
        self.cache = {}
        if cache_path.is_file():
            with cache_path.open(encoding="utf-8-sig", newline="") as f:
                for row in csv.DictReader(f):
                    address = (row.get("住所") or "").strip()
                    if address:
                        self.cache[address] = (
                            (row.get("緯度") or "").strip(),
                            (row.get("経度") or "").strip(),
                        )

    def lookup(self, address):
        """(緯度, 経度) の文字列ペアを返す。分からなければ空文字。"""
        address = (address or "").strip()
        if not address:
            return "", ""
        if address in self.cache:
            return self.cache[address]
        if not self.enabled:
            return "", ""

        query = urllib.parse.urlencode({"q": address})
        url = f"{GEOCODE_API}?{query}"
        try:
            request = urllib.request.Request(
                url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(request, timeout=30) as resp:
                payload = json.loads(resp.read().decode("utf-8"))
        except Exception as e:
            # 失敗はキャッシュしない（次回また試せるように）。
            print(f"  緯度経度の取得に失敗: {address}（{e}）")
            time.sleep(GEOCODE_INTERVAL)
            return "", ""

        time.sleep(GEOCODE_INTERVAL)  # アクセス間隔を守る

        lat = lon = ""
        if payload:
            # 応答はGeoJSON風。coordinates は [経度, 緯度] の順。
            coords = (payload[0].get("geometry") or {}).get("coordinates")
            if coords and len(coords) >= 2:
                lon, lat = str(coords[0]), str(coords[1])
        # 見つからなかった住所も空でキャッシュし、再問い合わせを防ぐ。
        self.cache[address] = (lat, lon)
        self._append_cache(address, lat, lon)
        return lat, lon

    def _append_cache(self, address, lat, lon):
        """キャッシュCSVに1行追記する（その都度保存＝再開可能）。"""
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)
        needs_header = not self.cache_path.is_file()
        with self.cache_path.open("a", encoding="utf-8-sig", newline="") as f:
            writer = csv.writer(f)
            if needs_header:
                writer.writerow(["住所", "緯度", "経度"])
            writer.writerow([address, lat, lon])


# --------------------------------------------------------------------
# 1社分の行を作る
# --------------------------------------------------------------------

def build_company_record(zip_path, collected_row, code_list,
                         extra_items):
    """zip1つから、会社1社分の情報（dict）を作る。

    collected_row は台帳の行（無ければ None）。
    code_list は EDINETコード一覧の辞書。
    """
    contexts, facts = read_company_zip(zip_path)

    # --- 書類管理番号・コード類を決める ---
    # 台帳があればそれが正。無ければファイル名
    # 「EDINETコード_証券コード_書類管理番号.zip」から拾う。
    stem_parts = zip_path.stem.split("_")
    doc_id = ""
    edinet_code = ""
    sec_code = ""
    submit_dt = ""
    period_end = ""
    company_name = ""
    if collected_row:
        doc_id = (collected_row.get("docID") or "").strip()
        edinet_code = (collected_row.get("EDINETコード") or "").strip()
        sec_code = (collected_row.get("証券コード") or "").strip()
        submit_dt = (collected_row.get("提出日時") or "").strip()
        period_end = (collected_row.get("対象期間終了") or "").strip()
        company_name = (collected_row.get("会社名") or "").strip()
    if not edinet_code and len(stem_parts) >= 3:
        edinet_code = stem_parts[0]
    if not sec_code and len(stem_parts) >= 3:
        sec_code = stem_parts[1]
    if not doc_id and len(stem_parts) >= 3:
        doc_id = stem_parts[2]
    if sec_code == "unknown":
        sec_code = ""
    if edinet_code == "unknown":
        edinet_code = ""

    # 証券コードは5桁（末尾0付き）で来ることがある。
    # 表示・照合しやすい4桁にそろえる（例：72030 → 7203）。
    if len(sec_code) == 5 and sec_code.endswith("0"):
        sec_code = sec_code[:4]

    # 決算期（対象期間終了）が台帳に無ければ、
    # コンテキストの期間終了日のうち最も新しいものを使う。
    if not period_end:
        ends = [c.period_end for c in contexts.values() if c.period_end]
        period_end = max(ends) if ends else ""

    # --- コード一覧での補完情報 ---
    code_info = code_list.get(edinet_code, {})
    if not sec_code and code_info.get("証券コード"):
        sec_code = code_info["証券コード"]
        if len(sec_code) == 5 and sec_code.endswith("0"):
            sec_code = sec_code[:4]

    # --- 会社名：表紙要素 → 台帳 → コード一覧 の順 ---
    name_fact = pick_fact(facts, contexts, COMPANY_NAME_CANDIDATES,
                          period_end, numeric=False)
    if name_fact and name_fact.as_text():
        company_name = name_fact.as_text()
    elif not company_name:
        company_name = code_info.get("会社名", "")

    # --- 本店所在地：表紙要素 → 名前探索 → コード一覧 の順 ---
    address = ""
    addr_fact = pick_fact(facts, contexts, ADDRESS_CANDIDATES,
                          period_end, numeric=False)
    if addr_fact is None:
        addr_fact = pick_by_name_search(
            facts, contexts, period_end,
            must_contain=("Address", "CoverPage"))
    if addr_fact is None:
        addr_fact = pick_by_name_search(
            facts, contexts, period_end,
            must_contain=("HeadOffice", "Address"))
    if addr_fact and addr_fact.as_text():
        address = addr_fact.as_text()
    if not address:
        address = code_info.get("所在地", "")

    record = {
        "証券コード": sec_code,
        "会社名": company_name,
        "EDINETコード": edinet_code,
        "決算期": period_end,
        "本店所在地": address,
        "緯度": "",
        "経度": "",
        "業種": code_info.get("業種", ""),
        "主要設備所在地": extract_facilities(facts, contexts, period_end),
        "書類管理番号": doc_id,
        "_submit_dt": submit_dt,     # 重複判定用（出力しない）
        "_filename": zip_path.name,  # 重複判定用（出力しない）
    }

    # --- 財務項目（候補リストで拾う） ---
    for item_name, candidates in FINANCE_CANDIDATES.items():
        fact = pick_fact(facts, contexts, candidates, period_end)
        if fact is None:
            record[item_name] = ""
        elif item_name == "1株当たり当期純利益":
            # EPSは円・銭の小数なので、整数化せずそのまま出す。
            value = fact.as_number()
            record[item_name] = f"{value:.2f}" if value is not None else ""
        else:
            record[item_name] = fact.as_int_text()

    # --- 自己資本比率＝純資産÷総資産×100（％、小数1桁） ---
    # 純資産には非支配株主持分も含まれるため概算値。
    record["自己資本比率"] = ""
    try:
        total_assets = float(record.get("総資産") or 0)
        net_assets = float(record.get("純資産") or 0)
        if total_assets > 0:
            record["自己資本比率"] = f"{net_assets / total_assets * 100:.1f}"
    except ValueError:
        pass


    # --- 詳細項目（あるだけ情報表示） ---
    # 数値項目：候補リスト→要素名の部分一致検索の順で拾う。
    for item_name, (candidates, searches, fmt) in \
            DETAIL_NUMERIC_CANDIDATES.items():
        fact = pick_fact(facts, contexts, candidates, period_end)
        if fact is None and searches:
            fact = pick_numeric_by_search(
                facts, contexts, period_end, searches)
        record[item_name] = format_detail_number(
            fact.as_number() if fact else None, fmt)

    # 有利子負債：借入金・社債・リース等、見つかったものを合計する。
    debt_total = 0.0
    debt_found = False
    for candidate in INTEREST_BEARING_DEBT_CANDIDATES:
        fact = pick_fact(facts, contexts, [candidate], period_end)
        if fact is not None and fact.as_number() is not None:
            debt_total += fact.as_number()
            debt_found = True
    record["有利子負債"] = str(int(round(debt_total))) if debt_found else ""

    # テキスト項目：代表者・事業内容など。
    for item_name, (candidates, searches, limit) in \
            DETAIL_TEXT_CANDIDATES.items():
        record[item_name] = pick_detail_text(
            facts, contexts, period_end, candidates, searches, limit)

    record["監査法人"] = extract_audit_firm(facts, contexts, period_end)
    # 決算月は対象期間終了の月から出す（例：2025-03-31 → 3月）。
    record["決算月"] = ""
    if len(period_end) >= 7 and period_end[5:7].isdigit():
        record["決算月"] = f"{int(period_end[5:7])}月"
    record["セグメント別売上高"] = extract_segments(
        facts, contexts, period_end)
    record["大株主"] = extract_major_shareholders(
        facts, contexts, period_end)
    record["役員"] = extract_officers(facts, contexts, period_end)

    # --- --items で指定された任意項目 ---
    for item_name in extra_items:
        fact = pick_fact(facts, contexts, [item_name], period_end)
        if fact is not None:
            record[item_name] = fact.as_int_text()
        else:
            text_fact = pick_fact(facts, contexts, [item_name],
                                  period_end, numeric=False)
            record[item_name] = text_fact.as_text() if text_fact else ""

    # allプリセット用に、生データも持たせておく。
    record["_contexts"] = contexts
    record["_facts"] = facts
    return record


def all_rows_for_record(record, extra_items):
    """allプリセット（縦持ち全項目）の行を作る。

    --items 指定時は、その要素名だけに絞る。
    """
    contexts = record["_contexts"]
    rows = []
    for fact in record["_facts"]:
        if extra_items and fact.name not in extra_items:
            continue
        ctx = contexts.get(fact.context_id)
        number = fact.as_number()
        if number is not None:
            # 数値は scale 反映済みにそろえる。整数で割り切れない
            # もの（EPS等の小数）はそのまま出す。
            value_text = str(int(round(number))) \
                if abs(number - round(number)) < 1e-9 else str(number)
        else:
            value_text = fact.as_text()
        rows.append({
            "証券コード": record["証券コード"],
            "会社名": record["会社名"],
            "EDINETコード": record["EDINETコード"],
            "決算期": record["決算期"],
            "書類管理番号": record["書類管理番号"],
            "要素名": fact.name,
            "コンテキスト": fact.context_id,
            "期間開始": ctx.period_start if ctx else "",
            "期間終了": ctx.period_end if ctx else "",
            "単位": fact.unit,
            "値": value_text,
        })
    return rows


# --------------------------------------------------------------------
# メイン
# --------------------------------------------------------------------

def build_arg_parser():
    parser = argparse.ArgumentParser(
        description="収集したXBRLをCSVに変換します。"
    )
    parser.add_argument("--data-dir", default=None,
                        help="収集データのフォルダ（既定: スクリプトと"
                             "同じ場所の kigyo-shokunin-data）")
    parser.add_argument("--preset",
                        choices=["map", "finance", "detail", "all"],
                        default="map",
                        help="出力の種類（既定: map）")
    parser.add_argument("--output", default=None,
                        help="出力CSVファイル（既定: ./kigyo-<preset>.csv）")
    parser.add_argument("--items", default="",
                        help="追加で出したいXBRL要素名（カンマ区切り）。"
                             "allプリセットでは絞り込みになる")
    parser.add_argument("--geocode", action="store_true",
                        help="本店所在地から緯度経度を求める"
                             "（国土地理院API、キャッシュ付き）")
    parser.add_argument("--limit", type=int, default=None,
                        help="処理するzip数の上限（試し運転用）")
    return parser


def main(argv=None):
    args = build_arg_parser().parse_args(argv)
    script_dir = Path(__file__).resolve().parent

    if args.data_dir:
        data_dir = Path(args.data_dir).expanduser().resolve()
    else:
        data_dir = script_dir / "kigyo-shokunin-data"
    xbrl_dir = data_dir / "xbrl"

    if not xbrl_dir.is_dir():
        print(f"エラー: XBRLフォルダが見つかりません: {xbrl_dir}")
        print("先に kigyo-shokunin-collect.py で収集するか、")
        print("--data-dir で場所を指定してください。")
        return 1

    extra_items = [s.strip() for s in args.items.split(",") if s.strip()]

    zip_paths = sorted(xbrl_dir.glob("*.zip"))
    if args.limit is not None:
        zip_paths = zip_paths[:max(args.limit, 0)]
    print(f"対象zip: {len(zip_paths)}件（{xbrl_dir}）")

    by_filename, _by_doc_id = load_collected(data_dir)
    code_list = load_code_list(data_dir)
    if code_list:
        print(f"EDINETコード一覧: {len(code_list)}件を読み込みました"
              "（業種・所在地の補完に使います）")
    else:
        print("注意: EDINETコード一覧が無いため、業種などは空欄になります。")

    # --- 全zipを読み、会社ごとの記録を作る ---
    records = []
    success = 0
    failure = 0
    for zip_path in zip_paths:
        try:
            record = build_company_record(
                zip_path, by_filename.get(zip_path.name),
                code_list, extra_items)
            records.append(record)
            success += 1
        except Exception as e:
            # 1ファイルの失敗で全体を止めない。
            failure += 1
            print(f"  失敗: {zip_path.name}（{e}）")

    # --- 同じ会社・同じ決算期の重複は提出日時が新しいものを優先 ---
    # 訂正報告書などで同じ決算期が複数ある場合の対策。
    # 台帳が無く提出日時が分からない時は、ファイル名順で後勝ち。
    deduped = {}
    for record in records:
        company_key = record["証券コード"] or record["EDINETコード"] \
            or record["会社名"]
        key = (company_key, record["決算期"])
        current = deduped.get(key)
        if current is None:
            deduped[key] = record
            continue
        new_rank = (record["_submit_dt"], record["_filename"])
        old_rank = (current["_submit_dt"], current["_filename"])
        if new_rank > old_rank:
            deduped[key] = record
    records = list(deduped.values())
    # 証券コード順に並べる（人が見て探しやすい順）。
    records.sort(key=lambda r: (r["証券コード"], r["EDINETコード"]))

    # --- 緯度経度（--geocode時。キャッシュ済みは常に使う） ---
    geocoder = Geocoder(data_dir / "geocode-cache.csv",
                        enabled=args.geocode)
    if args.geocode:
        print("本店所在地から緯度経度を求めます"
              "（キャッシュ済みの住所は問い合わせません）…")
    for record in records:
        lat, lon = geocoder.lookup(record["本店所在地"])
        record["緯度"], record["経度"] = lat, lon

    # --- 出力列を決めてCSVを書く ---
    if args.preset == "map":
        columns = MAP_COLUMNS + [i for i in extra_items
                                 if i not in MAP_COLUMNS]
        rows = records
    elif args.preset == "finance":
        columns = MAP_COLUMNS + FINANCE_EXTRA_COLUMNS + \
            [i for i in extra_items
             if i not in MAP_COLUMNS + FINANCE_EXTRA_COLUMNS]
        rows = records
    elif args.preset == "detail":
        # 地図用＋財務用＋会社詳細の全部入り。
        base = MAP_COLUMNS + FINANCE_EXTRA_COLUMNS + DETAIL_EXTRA_COLUMNS
        columns = base + [i for i in extra_items if i not in base]
        rows = records
    else:  # all
        columns = ALL_COLUMNS
        rows = []
        for record in records:
            rows.extend(all_rows_for_record(record, extra_items))

    output_path = Path(args.output) if args.output \
        else Path.cwd() / f"kigyo-{args.preset}.csv"
    with output_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)

    print()
    print(f"変換が終わりました: 成功 {success}件 / 失敗 {failure}件")
    print(f"出力: {output_path}（{len(rows)}行）")
    return 0


if __name__ == "__main__":
    sys.exit(main())
